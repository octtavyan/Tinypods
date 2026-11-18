import { Hono } from 'npm:hono@4';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';
import { sendEmail } from './email.tsx';
import { translateText } from './translate.tsx';
import { hasAIKey, aiTranslate, aiGenerateModel, aiGenerateField } from './ai.tsx';
import { notifyLeadWhatsApp } from './whatsapp.tsx';

const FUNCTION_NAME = 'make-server-c6f59878';
const app = new Hono();

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Helper function to update content version (invalidates cache)
async function updateContentVersion() {
  try {
    const timestamp = Date.now().toString();
    await kv.set("content:version", timestamp);
    console.log('✅ Content version updated:', timestamp);
  } catch (err) {
    console.error('❌ Failed to update content version:', err);
  }
}

// Health check endpoint
app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

// Ensure storage bucket exists (called by client before first upload)
app.post("/ensure-storage", async (c) => {
  try {
    await initializeStorage();
    return c.json({ success: true, bucket: "media" });
  } catch (err) {
    console.error("Error ensuring storage:", err);
    return c.json({ error: "Failed to ensure storage" }, 500);
  }
});

// Initialize storage bucket on startup
async function initializeStorage() {
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Single "media" bucket — matches client-side storage-upload.ts and SETUP_COMPLETE.sql
    const BUCKET_NAME = 'media';

    const { data: existingBuckets } = await supabase.storage.listBuckets();
    const bucketExists = existingBuckets?.some(b => b.name === BUCKET_NAME);
      
    if (!bucketExists) {
      const { data, error } = await supabase.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 52428800, // 50MB
        allowedMimeTypes: ['image/*', 'video/*'],
      });
        
      if (error) {
        console.error(`Error creating bucket ${BUCKET_NAME}:`, error);
      } else {
        console.log(`✅ Created storage bucket: ${BUCKET_NAME}`);
      }
    } else {
      // Ensure bucket is public
      const { error: updateError } = await supabase.storage.updateBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 52428800,
        allowedMimeTypes: ['image/*', 'video/*']
      });
        
      if (updateError) {
        console.error(`Error updating bucket ${BUCKET_NAME}:`, updateError);
      }
    }

    // Create RLS policies for authenticated uploads (uses service role so this works)
    try {
      // Drop and recreate policies to ensure they're correct
      const policyStatements = [
        `DROP POLICY IF EXISTS "Public read access for media" ON storage.objects`,
        `CREATE POLICY "Public read access for media" ON storage.objects FOR SELECT TO public USING (bucket_id = 'media')`,
        `DROP POLICY IF EXISTS "Authenticated upload for media" ON storage.objects`,
        `CREATE POLICY "Authenticated upload for media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media')`,
        `DROP POLICY IF EXISTS "Authenticated update for media" ON storage.objects`,
        `CREATE POLICY "Authenticated update for media" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media')`,
        `DROP POLICY IF EXISTS "Authenticated delete for media" ON storage.objects`,
        `CREATE POLICY "Authenticated delete for media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media')`,
      ];

      for (const sql of policyStatements) {
        await supabase.rpc('pg_temp_exec', { query: sql }).catch(() => {
          // RPC may not exist — policies should be created via SETUP_COMPLETE.sql
        });
      }
    } catch (policyErr) {
      // Non-fatal: policies may already exist or need to be created via SQL Editor
      console.warn('Auto-policy creation skipped (run SETUP_COMPLETE.sql if uploads fail):', policyErr);
    }
  } catch (err) {
    console.error('Error initializing storage:', err);
  }
}

// Initialize storage on startup
initializeStorage();

// Signup endpoint - Creates admin user
app.post("/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }

    // Create Supabase admin client with service role key
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Create the user with admin privileges
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name: name || 'Admin' },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.error('Signup error while creating admin user:', error);
      return c.json({ error: error.message }, 400);
    }

    return c.json({ 
      success: true, 
      message: "Admin user created successfully",
      user: { id: data.user.id, email: data.user.email }
    });
  } catch (err) {
    console.error('Signup error - unexpected error during user creation:', err);
    return c.json({ error: "Failed to create user" }, 500);
  }
});

// Initialize default CMS content
app.post("/initialize", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Define all pages that should exist
    const pagesToCreate = [
      {
        id: "landing-page",
        slug: "landing-page",
        title: "Landing Page",
      },
      {
        id: "black-star-detail",
        slug: "black-star-detail",
        title: "Black Star Detail",
      },
      {
        id: "bunky-detail",
        slug: "bunky-detail",
        title: "Bunky Detail",
      },
      {
        id: "faq-page",
        slug: "faq-page",
        title: "FAQ Page",
      },
      {
        id: "about-page",
        slug: "about-page",
        title: "About Page",
      },
      {
        id: "contact-page",
        slug: "contact-page",
        title: "Contact Page",
      },
      {
        id: "terms-page",
        slug: "terms-page",
        title: "Terms & Conditions",
      },
      {
        id: "privacy-page",
        slug: "privacy-page",
        title: "Privacy Policy",
      }
    ];

    // Create each page if it doesn't exist (idempotent)
    for (const pageData of pagesToCreate) {
      const existingPage = await kv.get(`page:${pageData.id}`);
      if (!existingPage) {
        const page = {
          ...pageData,
          createdAt: new Date().toISOString()
        };
        await kv.set(`page:${pageData.id}`, page);
      } else {
        // Update existing page to ensure title is correct
        const updatedPage = {
          ...existingPage,
          title: pageData.title,
          slug: pageData.slug
        };
        await kv.set(`page:${pageData.id}`, updatedPage);
      }
    }

    // Create default hero section if it doesn't exist
    const heroSectionKey = "section:landing-page:hero-section";
    const existingHeroSection = await kv.get(heroSectionKey);
    
    if (!existingHeroSection) {
      const heroSection = {
        id: "landing-page:hero-section",
        pageId: "landing-page",
        sectionName: "Hero Section",
        content: {
          heading: "modern quality solutions",
          subheading: "design-driven homes for modern life style",
          media: []
        }
      };
      await kv.set(heroSectionKey, heroSection);
    }

    // Create default FAQ page section (preserve existing content if it exists)
    const faqSectionKey = "section:faq-page:faq-section";
    const existingFaqSection = await kv.get(faqSectionKey);
    if (!existingFaqSection) {
      const faqSection = {
        id: "faq-page:faq-section",
        pageId: "faq-page",
        sectionName: "FAQ Section",
        content: {
          title: "Frequently Asked Questions",
          subtitle: "Find answers to common questions about our modular homes",
          faqs: [
            {
              question: "What does a turnkey modular home mean and what does the turnkey package include?",
              answer: "A turnkey modular home means you receive a completely finished, equipped, and ready-to-move-in dwelling. For TINYPODS modular homes, the turnkey concept includes complete interior and exterior finishes, high-performance thermal insulation, fully equipped bathrooms with all sanitary equipment, finished water and electrical installations, as well as an inverter heating system."
            },
            {
              question: "What are the advantages and benefits of a modular home compared to traditional construction?",
              answer: "Modular homes offer multiple advantages: reduced construction time (8 weeks vs 6-12 months), predictable and fixed costs, superior quality due to controlled manufacturing, high energy efficiency, and design flexibility."
            },
            {
              question: "How long does the construction process take?",
              answer: "The entire process takes approximately 65 days: 60 days for prefabrication in our factory, 2 days for transport, and 3 days for on-site installation and finishing."
            },
            {
              question: "Do I need a building permit for a modular home?",
              answer: "Yes, modular homes require the same building permits as traditional homes. We can assist you with the documentation and approval process."
            }
          ]
        },
        content_en: {
          title: "Frequently Asked Questions",
          subtitle: "Find answers to common questions about our modular homes",
          faqs: [
            {
              question: "What does a turnkey modular home mean and what does the turnkey package include?",
              answer: "A turnkey modular home means you receive a completely finished, equipped, and ready-to-move-in dwelling. For TINYPODS modular homes, the turnkey concept includes complete interior and exterior finishes, high-performance thermal insulation, fully equipped bathrooms with all sanitary equipment, finished water and electrical installations, as well as an inverter heating system."
            }
          ]
        },
        content_ro: {
          title: "Întrebări Frecvente",
          subtitle: "Găsiți răspunsuri la întrebările comune despre casele noastre modulare",
          faqs: [
            {
              question: "Ce înseamnă casa modulară la cheie și ce include pachetul turnkey?",
              answer: "O casă modulară la cheie înseamnă că primiți o locuință complet finisată, echipată și gata de mutat. Pentru casele modulare TINYPODS, conceptul la cheie include finisaje complete interioare și exterioare, izolație termică performantă, băi complet echipate cu toate dotările sanitare, instalații de apă și electrice finalizate, precum și sistem de încălzire cu inverter."
            }
          ]
        }
      };
      await kv.set(faqSectionKey, faqSection);
    }

    // Create default About page section (preserve existing content if it exists)
    const aboutSectionKey = "section:about-page:about-section";
    const existingAboutSection = await kv.get(aboutSectionKey);
    if (!existingAboutSection) {
      const aboutSection = {
        id: "about-page:about-section",
        pageId: "about-page",
        sectionName: "About Section",
        content: {
          heroTitle: "Tiny House din container",
          heroSubtitle: "De la o simplă schită la un cămin modern!",
          heroDescription: "Transformarea unui container într-un spațiu eficient, primitor și complet echipat pentru un trai confortabil.",
          heroImageLeft: [],
          heroImageRight: [],
          galleryTitle: "",
          galleryImages: [],
          showroomTitle: "Showroom Tiny House",
          showroomDescription: "Cu fiecare detaliu finalizat, am plasat Tiny House-ul în noua noastră locație, la doar 5 minute de Centura Bucureștiului și suntem gata să primim oaspeți. Suntem încântați să vă împărtășim mai multe despre procesul de construcție și să vă arătăm fiecare detaliu al acestei căsuțe.",
          showroomPhone: "0732 414 946",
          factoryDescription: "Frumușani, Călărași",
          factoryLocation: "Strada București, nr. 11A, Frumușani, Jud. Călărași",
          mapLatitude: "44.4833",
          mapLongitude: "26.5167"
        },
        content_en: {
          heroTitle: "Tiny House from Container",
          heroSubtitle: "From a simple sketch to a modern home!",
          heroDescription: "Transforming a container into an efficient, welcoming and fully equipped space for comfortable living.",
          showroomTitle: "Tiny House Showroom",
          showroomDescription: "With every detail finalized, we have placed the Tiny House in our new location, just 5 minutes from the Bucharest Ring Road and we are ready to welcome guests. We are excited to share more about the construction process and show you every detail of this cottage."
        },
        content_ro: {
          heroTitle: "Tiny House din container",
          heroSubtitle: "De la o simplă schită la un cămin modern!",
          heroDescription: "Transformarea unui container într-un spațiu eficient, primitor și complet echipat pentru un trai confortabil.",
          showroomTitle: "Showroom Tiny House"
        }
      };
      await kv.set(aboutSectionKey, aboutSection);
    }

    // Contact page - no database section needed (hardcoded in component)

    // Create default Terms page section (preserve existing content if it exists)
    const termsSectionKey = "section:terms-page:terms-section";
    const existingTermsSection = await kv.get(termsSectionKey);
    if (!existingTermsSection) {
      const termsSection = {
        id: "terms-page:terms-section",
        pageId: "terms-page",
        sectionName: "Terms Section",
        content: {
          title: "Terms & Conditions",
          lastUpdated: "December 2024",
          intro: "Please read these terms and conditions carefully before using our services.",
          sections: [
            {
              title: "1. Acceptance of Terms",
              content: "By accessing and using TINYPODS services, you accept and agree to be bound by the terms and provisions of this agreement."
            },
            {
              title: "2. Use of Services",
              content: "Our modular home services are provided for personal and commercial use in accordance with applicable laws and regulations. You agree to use our services responsibly and in compliance with all local building codes and regulations."
            },
            {
              title: "3. Orders and Payments",
              content: "All orders for modular homes are subject to availability and confirmation. Payment terms will be outlined in your individual contract. We reserve the right to refuse or cancel orders at our discretion."
            },
            {
              title: "4. Delivery and Installation",
              content: "Delivery timelines are estimates and may vary based on location, weather conditions, and other factors. Installation services are provided by qualified professionals and are subject to site-specific requirements."
            },
            {
              title: "5. Warranties",
              content: "Our modular homes come with manufacturer warranties as specified in your contract. These warranties cover materials and workmanship under normal use conditions."
            },
            {
              title: "6. Limitation of Liability",
              content: "TINYPODS shall not be liable for any indirect, incidental, special, or consequential damages arising from the use of our products or services."
            },
            {
              title: "7. Modifications to Terms",
              content: "We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting to our website."
            },
            {
              title: "8. Governing Law",
              content: "These terms are governed by the laws of Romania. Any disputes shall be resolved in the courts of Romania."
            }
          ]
        },
        content_en: {
          title: "Terms & Conditions"
        },
        content_ro: {
          title: "Termeni și Condiții",
          intro: "Vă rugăm să citiți cu atenție acești termeni și condiții înainte de a utiliza serviciile noastre."
        }
      };
      await kv.set(termsSectionKey, termsSection);
    }

    // Create default Privacy page section (preserve existing content if it exists)
    const privacySectionKey = "section:privacy-page:privacy-section";
    const existingPrivacySection = await kv.get(privacySectionKey);
    if (!existingPrivacySection) {
      const privacySection = {
        id: "privacy-page:privacy-section",
        pageId: "privacy-page",
        sectionName: "Privacy Section",
        content: {
          title: "Privacy Policy",
          lastUpdated: "December 2024",
          intro: "At TINYPODS, we are committed to protecting your privacy and personal information. This Privacy Policy explains how we collect, use, and safeguard your data.",
          sections: [
            {
              title: "1. Information We Collect",
              content: "We collect information that you provide directly to us, including: Name and contact information (email, phone number, address), Project details and preferences for your modular home, Payment and billing information, Communications with our team, and Website usage data and analytics."
            },
            {
              title: "2. How We Use Your Information",
              content: "We use the collected information to: Process your orders and deliver our services, Communicate with you about your project, Improve our products and services, Send you updates and marketing communications (with your consent), Comply with legal obligations, and Protect against fraud and unauthorized access."
            },
            {
              title: "3. Information Sharing",
              content: "We do not sell your personal information. We may share your information with: Service providers who assist in our operations, Professional advisors (lawyers, accountants), Law enforcement when required by law, and Third parties with your explicit consent."
            },
            {
              title: "4. Data Security",
              content: "We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the internet is 100% secure."
            },
            {
              title: "5. Your Rights",
              content: "Under applicable data protection laws, you have the right to: Access your personal data, Correct inaccurate data, Request deletion of your data, Object to processing of your data, Request data portability, and Withdraw consent at any time."
            },
            {
              title: "6. Cookies and Tracking",
              content: "We use cookies and similar tracking technologies to improve your browsing experience, analyze website traffic, and personalize content. You can control cookie preferences through your browser settings."
            },
            {
              title: "7. Contact Us",
              content: "If you have questions or concerns about this Privacy Policy, please contact us at hello@tinypods.ro"
            }
          ]
        },
        content_en: {
          title: "Privacy Policy"
        },
        content_ro: {
          title: "Politica de Confidențialitate",
          intro: "Această Politică de Confidențialitate descrie cum colectăm, utilizăm și protejăm informațiile dumneavoastră personale."
        }
      };
      await kv.set(privacySectionKey, privacySection);
    }

    return c.json({ 
      success: true, 
      message: "All 8 pages and sections created/updated successfully!" 
    });
  } catch (err) {
    console.error('Initialize error:', err);
    return c.json({ error: "Failed to initialize content" }, 500);
  }
});

// Get all pages
app.get("/pages", async (c) => {
  try {
    const pages = await kv.getByPrefix("page:");
    // Always return an array, even if empty
    return c.json({ pages: pages || [] });
  } catch (err) {
    console.error('Error fetching pages:', err);
    return c.json({ error: "Failed to fetch pages" }, 500);
  }
});

// Quick version check endpoint - returns hash of all content for cache validation
app.get("/version", async (c) => {
  try {
    // Get content version timestamp (stored separately for fast access)
    const version = await kv.get("content:version");
    
    if (!version) {
      // If no version exists, create one
      const timestamp = Date.now().toString();
      await kv.set("content:version", timestamp);
      return c.json({ version: timestamp });
    }
    
    return c.json({ version });
  } catch (err) {
    console.error('Error fetching version:', err);
    return c.json({ error: "Failed to fetch version" }, 500);
  }
});

// Get a single page
app.get("/pages/:pageId", async (c) => {
  try {
    const pageId = c.req.param('pageId');
    const page = await kv.get(`page:${pageId}`);
    
    if (!page) {
      return c.json({ error: "Page not found" }, 404);
    }
    
    return c.json({ page });
  } catch (err) {
    console.error('Error fetching page:', err);
    return c.json({ error: "Failed to fetch page" }, 500);
  }
});

// Get sections for a page
app.get("/pages/:pageId/sections", async (c) => {
  try {
    const pageId = c.req.param('pageId');
    let sections = [];
    
    // Only return sections for landing-page
    if (pageId === 'landing-page') {
      // Define all sections with their default content
      const sectionDefinitions = [
        {
          key: "hero-section",
          sectionName: "Hero Section",
          content: {
            heading: "modern quality solutions",
            subheading: "design-driven homes for modern life style",
            media: []
          }
        },
        {
          key: "models-section",
          sectionName: "Models Section",
          content: {
            model1: {
              name: "Black Star",
              size: "24 m² external footprint",
              dimensions: "3.2 × 7.5 m",
              description: "specifically build for your Garden Office/Air Bnb/Tiny Living",
              image: [{
                id: "default-model1",
                url: "figma:asset/6940908381d19666ae2e8d38eab8bbef19bbfae6.png",
                filename: "model1.png",
                type: "image/png"
              }]
            },
            model2: {
              name: "Bunky",
              size: "19.2 m² external footprint",
              dimensions: "3.2 × 6 m",
              description: "specifically build for your Garden Office/Air Bnb/Tiny Living",
              image: [{
                id: "default-model2",
                url: "figma:asset/d2c64149e0568808b03d7ece7d3dffe0b231c92a.png",
                filename: "model2.png",
                type: "image/png"
              }]
            }
          }
        },
        {
          key: "move-in-8-weeks-section",
          sectionName: "Move In 8 Weeks Section",
          content: {
            heading: "Move in 8 weeks",
            description: "No heavy construction, no stress, after is fabricated offsite we will delivered it to your location and place in position in 1 day!",
            image: [{
              id: "default-movein",
              url: "figma:asset/00a6a8295fb9b3a9ea286656c229c70b0d006b2e.png",
              filename: "movein.png",
              type: "image/png"
            }],
            step1Title: "Prefabrication",
            step1Description: "Built with precision in 60 days",
            step2Title: "Transport",
            step2Description: "Delivered to you in 2 days.",
            step3Title: "Delivery",
            step3Description: "Ready to move-in in 3 days."
          }
        },
        {
          key: "radical-efficiency-section",
          sectionName: "Radical Efficiency Section",
          content: {
            heading: "Designed for\nefficient living",
            description: "A compact building envelope helps reduce the space that needs to be heated and cooled. TinyPods combines continuous insulation, high-performance glazing and efficient heating, cooling and ventilation to create comfortable compact spaces for year-round use.",
            image: [{
              id: "default-efficiency",
              url: "figma:asset/30ccf489e774cb01263548e4a8f8ca43c321ecda.png",
              filename: "efficiency.png",
              type: "image/png"
            }],
            feature1: {
              title: "Continuous insulation",
              description: "Closed-cell sprayed polyurethane foam (supplier reference λ ≈ 0.021 W/(m·K)) follows the shape of the structure, limiting gaps in the insulation layer."
            },
            feature2: {
              title: "High-performance windows",
              description: "Insulated Salamander window systems combine multi-chamber profiles, multiple seals and insulated glazing."
            },
            feature3: {
              title: "Compact by design",
              description: "Smaller internal volumes can require less energy to condition than much larger buildings; actual consumption depends on climate, orientation, occupancy and equipment."
            }
          }
        },
        {
          key: "clean-modern-perfect-section",
          sectionName: "Clean Modern Perfect Section",
          content: {
            heading: "Clean Modern\nPerfect",
            description: "We spend over 80% of our lives indoors. You deserve a healthy environment, and a well-designed interior with controlled ventilation helps create a comfortable, healthy environment. Discover why it matters.",
            image: [{
              id: "default-clean",
              url: "figma:asset/b99569c5cd72123fe4a6a1e6b5ae4ea81860f6ce.png",
              filename: "clean.png",
              type: "image/png"
            }]
          }
        },
        {
          key: "metal-structure-section",
          sectionName: "Metal Structure Section",
          content: {
            heading: "Metal structure\nwith chasis",
            description: "Every TinyPod starts with an independent steel base chassis and a lightweight metal structure designed for off-site production and transportation.",
            image: [{
              id: "default-metal",
              url: "figma:asset/1671aef4a8058ff3ae359c1dc7921e83b0b03ff8.png",
              filename: "metal.png",
              type: "image/png"
            }],
            feature1: {
              title: "Steel structure",
              description: "Independent chassis designed for off-site production and transport."
            },
            feature2: {
              title: "Protected envelope",
              description: "Sheathing, membranes and durable facade finishes protect against weather."
            },
            feature3: {
              title: "High-performance openings",
              description: "Insulated windows and doors provide daylight while limiting heat transfer and air leakage."
            }
          }
        },
        {
          key: "air-quality-section",
          sectionName: "Air Quality Section",
          content: {
            image: [{
              id: "default-air",
              url: "figma:asset/e02889c471129f95244e85bc272655ebccf732e7.png",
              filename: "air.png",
              type: "image/png"
            }],
            feature1: {
              title: "Controlled ventilation",
              description: "Ventilation helps keep indoor air fresh."
            },
            feature2: {
              title: "Daylight",
              description: "Large glazed openings connect the interior with its surroundings."
            },
            feature3: {
              title: "Comfort",
              description: "Insulation and fresh air support restful, comfortable stays."
            }
          }
        },
        {
          key: "secure-intelligent-section",
          sectionName: "Secure & Intelligent Section",
          content: {
            heading: "Secure & Intelligent",
            description: "TINYPODS puts your wellness first. Wide windows link you with the outdoors, innovative lighting and blinds cater to your requirements and is defining the place to call your home",
            image: [{
              id: "default-secure",
              url: "figma:asset/dfd085d74eaa9d241f3bcf7c6e1d7cd2a5584e69.png",
              filename: "secure.png",
              type: "image/png"
            }]
          }
        },
        {
          key: "sound-insulation-section",
          sectionName: "Sound Insulation Section",
          content: {
            image: [{
              id: "default-sound",
              url: "figma:asset/5faa91e7d417baf6d714ffb8e3c464a0951f7ac8.png",
              filename: "sound.png",
              type: "image/png"
            }],
            feature1: {
              title: "Amazing sound insulation",
              description: "By design the insulation and top quality windows create complete  tranquillity."
            },
            feature2: {
              title: "AI automations",
              description: "Velux system, AC and smart locks included in turnkey models"
            },
            feature3: {
              title: "Heat recovery ventilation",
              description: "For a healthy environment in wich you do not need to open the windows"
            }
          }
        },
        {
          key: "architecture-section",
          sectionName: "Architecture Section",
          content: {
            heading: "Architecture",
            description: "Complete architectural project with detailed construction structures/installations  for every approval needed by the authorities",
            image1: [{
              id: "default-arch1",
              url: "figma:asset/39c5a905f0b73a4267ec4824d88a12c0d616660f.png",
              filename: "architecture1.png",
              type: "image/png"
            }],
            image2: [{
              id: "default-arch2",
              url: "figma:asset/04f960b760adb099f4b1e3ac369877493172fc72.png",
              filename: "architecture2.png",
              type: "image/png"
            }],
            feature1: {
              title: "No classic foundation  needed",
              description: "Our models  can be placed on ground screws. It's faster,  cheaper & reliable"
            },
            feature2: {
              title: "Easily expandable ",
              description: "Different configurations that can be extended in the future"
            },
            feature3: {
              title: "Relocation",
              description: "You need to move someplace else? Why not take your home with you?"
            }
          }
        },
        {
          key: "discover-section",
          sectionName: "Discover Section",
          content: {
            heading: "Discover the\nmodels",
            subheading: "DOWNLOAD",
            description: "We have transparent prices and configuration right here",
            buttonText: "Discover",
            image: [{
              id: "default-discover",
              url: "figma:asset/58568ffa2142b79fdda1c9afbf1777ca5801393d.png",
              filename: "discover.png",
              type: "image/png"
            }]
          }
        },
        {
          key: "footer-section",
          sectionName: "Footer Section",
          content: {
            companyName: "TINYPODS",
            tagline: "Building sustainable modular homes for modern living",
            email: "hello@tinypods.ro",
            phone: "+40 770 123 456",
            address: "123 Innovation Street, City, Country",
            legalInfo: "TINYPODS S.R.L ; VAT50508421 ; (EUID): ROONRC.J2024019956002",
            copyrightText: "© 2025 All rights reserved.",
            termsLink: "#terms",
            privacyLink: "#privacy",
            navigationColumns: [
              {
                title: "",
                links: [
                  { label: "Catalog", url: "#catalog" },
                  { label: "Contact", url: "#contact" }
                ]
              },
              {
                title: "",
                links: [
                  { label: "Efficient", url: "#efficient" },
                  { label: "Healthy", url: "#healthy" },
                  { label: "8 weeks", url: "#8weeks" }
                ]
              },
              {
                title: "",
                links: [
                  { label: "Blackstar", url: "#blackstar" },
                  { label: "Bunky", url: "#bunky" },
                  { label: "Configure", url: "#configure" }
                ]
              },
              {
                title: "",
                links: [
                  { label: "Electrician", url: "#electrician" },
                  { label: "Plumber", url: "#plumber" },
                  { label: "Architect", url: "#architect" }
                ]
              },
              {
                title: "",
                links: [
                  { label: "hello@tinypods.ro", url: "mailto:hello@tinypods.ro" },
                  { label: "+40 770 123 456", url: "tel:+40770123456" }
                ]
              }
            ]
          }
        }
      ];

      // Create or get each section
      for (const def of sectionDefinitions) {
        const sectionKey = `section:${pageId}:${def.key}`;
        const existingSection = await kv.get(sectionKey);
        
        if (!existingSection) {
          const newSection = {
            id: `${pageId}:${def.key}`,
            pageId: pageId,
            sectionName: def.sectionName,
            content: def.content
          };
          await kv.set(sectionKey, newSection);
          sections.push(newSection);
        } else {
          sections.push(existingSection);
        }
      }
    } else if (pageId === 'black-star-detail') {
      // Black Star detail page sections
      const blackStarDefinitions = [
        {
          key: "model-details",
          sectionName: "Model Details",
          content: {
            name: "Blackstar",
            baseStructurePrice: "€16,529",
            baseStructurePriceVat: "€20,000",
            turnkeyPrice: "€24,793",
            turnkeyPriceVat: "€30,000",
            specs: `24 m² external footprint - 3.2 × 7.5 m, main level + loft. Wide and tall enough to feel spacious\n\nSteel Frame - 1.4 mm zinc plated for anticorrosion, strong durability, weight-bearing steel fabrication is 30% to 50% lighter than a wooden equivalent, highly resistant to fire, pest resistance and moisture proof\n\n9 cm Polyurethane Insulation (closed cell) - rigid foam, with a high density of approximately 30-40 kg/m3 and presents an excellent thermal conductivity coefficient, located around the value of λ~0.021 W/(m.K)`,
            details: `18.000 BTU Ac inverter VIVAX - hidden in the wall with 360 degrees air draft with individual controls, works from -20 to +50 heat and cool wifi ready for smart home, night mode\n\n6 chambers Salamander profiles - Salamanader GreenEvolution 76 MD PREMIUM (3 gaskets), profiles made in Germany`,
            baseStructureTitle: "Base structure",
            baseStructureItems: [
              "Metal chassis and walls",
              "Close cell foam insulation",
              "Electrical and plumbing",
              "Salamander tri-panel anti-reflective windows",
              "OSB interior finish"
            ],
            turnkeyTitle: "Turnkey",
            turnkeyItems: [
              "Turnkey",
              "Metal chassis and walls",
              "Close cell foam insulation",
              "Electrical and plumbing",
              "Salamander tri-panel anti-reflective windows",
              "OSB interior finish",
              "Fully equipped bathroom",
              "MDF walls",
              "AC/Boiler with wifi",
              "Interior/exterior lights and outlets",
              "Laminated Floors",
              "Additional Velux windows are available"
            ],
            askForInfoButton: "Ask for more info",
            timelineStep1Title: "Prefabrication",
            timelineStep1Description: "Built with precision in 60 days",
            timelineStep2Title: "Transport",
            timelineStep2Description: "Delivered to you in 2 days.",
            timelineStep3Title: "Delivery",
            timelineStep3Description: "Ready to move-in in 3 days.",
            galleryImages: [],
            mainImage: [],
            timelineImage: []
          }
        }
      ];

      for (const def of blackStarDefinitions) {
        const sectionKey = `section:${pageId}:${def.key}`;
        const existingSection = await kv.get(sectionKey);
        
        if (!existingSection) {
          const newSection = {
            id: `${pageId}:${def.key}`,
            pageId: pageId,
            sectionName: def.sectionName,
            content: def.content
          };
          await kv.set(sectionKey, newSection);
          sections.push(newSection);
        } else {
          sections.push(existingSection);
        }
      }
    } else if (pageId === 'bunky-detail') {
      // Bunky detail page sections
      const bunkyDefinitions = [
        {
          key: "model-details",
          sectionName: "Model Details",
          content: {
            name: "Bunky",
            baseStructurePrice: "€12,000",
            baseStructurePriceVat: "€14,520",
            turnkeyPrice: "€18,000",
            turnkeyPriceVat: "€21,780",
            specs: `19.2 m² external footprint - 3.2 × 6 m, single level. Compact and efficient\n\nSteel Frame - 1.4 mm zinc plated for anticorrosion, strong durability, weight-bearing steel fabrication is 30% to 50% lighter than a wooden equivalent, highly resistant to fire, pest resistance and moisture proof\n\n9 cm Polyurethane Insulation (closed cell) - rigid foam, with a high density of approximately 30-40 kg/m3 and presents an excellent thermal conductivity coefficient, located around the value of λ~0.021 W/(m.K)`,
            details: `12.000 BTU Ac inverter VIVAX - hidden in the wall with 360 degrees air draft with individual controls, works from -20 to +50 heat and cool wifi ready for smart home, night mode\n\n6 chambers Salamander profiles - Salamanader GreenEvolution 76 MD PREMIUM (3 gaskets), profiles made in Germany`,
            baseStructureTitle: "Base structure",
            baseStructureItems: [
              "Metal chassis and walls",
              "Close cell foam insulation",
              "Electrical and plumbing",
              "Salamander tri-panel anti-reflective windows",
              "OSB interior finish"
            ],
            turnkeyTitle: "Turnkey",
            turnkeyItems: [
              "Turnkey",
              "Metal chassis and walls",
              "Close cell foam insulation",
              "Electrical and plumbing",
              "Salamander tri-panel anti-reflective windows",
              "OSB interior finish",
              "Fully equipped bathroom",
              "MDF walls",
              "AC/Boiler with wifi",
              "Interior/exterior lights and outlets",
              "Laminated Floors",
              "Additional Velux windows are available"
            ],
            askForInfoButton: "Ask for more info",
            timelineStep1Title: "Prefabrication",
            timelineStep1Description: "Built with precision in 60 days",
            timelineStep2Title: "Transport",
            timelineStep2Description: "Delivered to you in 2 days.",
            timelineStep3Title: "Delivery",
            timelineStep3Description: "Ready to move-in in 3 days.",
            galleryImages: [],
            mainImage: [],
            timelineImage: []
          }
        }
      ];

      for (const def of bunkyDefinitions) {
        const sectionKey = `section:${pageId}:${def.key}`;
        
        // Retry logic for get
        let existingSection = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            existingSection = await kv.get(sectionKey);
            break;
          } catch (err) {
            console.error(`[Attempt ${attempt}/3] Error getting section ${sectionKey}:`, err);
            if (attempt < 3) await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
          }
        }
        
        if (!existingSection) {
          const newSection = {
            id: `${pageId}:${def.key}`,
            pageId: pageId,
            sectionName: def.sectionName,
            content: def.content
          };
          
          // Retry logic for set
          for (let attempt = 1; attempt <= 3; attempt++) {
            try {
              await kv.set(sectionKey, newSection);
              break;
            } catch (err) {
              console.error(`[Attempt ${attempt}/3] Error setting section ${sectionKey}:`, err);
              if (attempt < 3) await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
              else throw err;
            }
          }
          sections.push(newSection);
        } else {
          sections.push(existingSection);
        }
      }
    } else {
      // For other pages, get all sections with retry
      let lastError = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          sections = await kv.getByPrefix(`section:${pageId}:`);
          break;
        } catch (err) {
          lastError = err;
          console.error(`[Attempt ${attempt}/3] Error getting sections for ${pageId}:`, err);
          if (attempt < 3) await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
        }
      }
      if (lastError && sections.length === 0) throw lastError;
    }
    
    return c.json({ sections });
  } catch (err) {
    console.error('Error fetching sections (all retries failed):', err);
    return c.json({ 
      error: "Failed to fetch sections",
      details: err instanceof Error ? err.message : String(err)
    }, 500);
  }
});

// Get a single section
app.get("/pages/:pageId/sections/:sectionName", async (c) => {
  try {
    const pageId = c.req.param('pageId');
    const sectionName = decodeURIComponent(c.req.param('sectionName'));
    // Convert section name to key format (remove special chars, lowercase, replace spaces with dashes)
    const sectionKey = `section:${pageId}:${sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    
    // Add retry logic for database connectivity issues
    let section = null;
    let lastError = null;
    const maxRetries = 3;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        section = await kv.get(sectionKey);
        break; // Success, exit retry loop
      } catch (err) {
        lastError = err;
        console.error(`[Attempt ${attempt}/${maxRetries}] Error fetching section:`, err);
        
        if (attempt < maxRetries) {
          // Wait before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
        }
      }
    }
    
    if (lastError && !section) {
      throw lastError;
    }
    
    if (!section) {
      // Return 404 without logging error - sections may not exist yet
      return c.json({ error: "Section not found" }, 404);
    }
    
    return c.json({ section });
  } catch (err) {
    console.error('Error fetching section (all retries failed):', err);
    return c.json({ 
      error: "Failed to fetch section", 
      details: err instanceof Error ? err.message : String(err)
    }, 500);
  }
});

// Update section content
app.put('/pages/:pageId/sections/:sectionName', async (c) => {
  try {
    const pageId = c.req.param('pageId');
    const sectionName = decodeURIComponent(c.req.param('sectionName'));
    const { content, content_ro } = await c.req.json();

    // Convert section name to key format (remove special chars, lowercase, replace spaces with dashes)
    const sectionKey = `section:${pageId}:${sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    
    // Retry logic for get
    let existingSection = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        existingSection = await kv.get(sectionKey);
        break;
      } catch (err) {
        console.error(`[Attempt ${attempt}/3] Error getting section for update:`, err);
        if (attempt < 3) await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
      }
    }

    if (!existingSection) {
      // Return 404 without logging error - sections may not exist yet
      return c.json({ error: "Section not found" }, 404);
    }

    const updatedSection = {
      ...existingSection,
      content, // Deprecated, kept for backward compatibility
      content_en: content, // English content (primary)
      content_ro: content_ro || content // Romanian content (manual or fallback to English)
    };

    // Retry logic for set
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await kv.set(sectionKey, updatedSection);
        break;
      } catch (err) {
        console.error(`[Attempt ${attempt}/3] Error saving section:`, err);
        if (attempt < 3) await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
        else throw err;
      }
    }

    // Update content version to invalidate cache
    await updateContentVersion();

    return c.json({ success: true, section: updatedSection });
  } catch (err) {
    console.error('Error updating section (all retries failed):', err);
    return c.json({ 
      error: "Failed to update section",
      details: err instanceof Error ? err.message : String(err)
    }, 500);
  }
});

// Helper function to optimize images (placeholder for future implementation)
// In Supabase Edge Functions, native image processing libraries don't work
// For now, images are stored as-is. Future: Use Supabase's built-in image transformations
// by serving images with query parameters like ?width=800&quality=80
async function optimizeImage(file: File): Promise<Blob> {
  const isImage = file.type.startsWith('image/');
  
  // Only process images, skip other file types
  if (!isImage) {
    return file;
  }
  
  // Skip SVG files - they're already optimized and vector-based
  if (file.type === 'image/svg+xml') {
    return file;
  }
  
  try {
    // Read the file as array buffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Try to import sharp - if it fails, return original
    let sharp;
    try {
      sharp = (await import('npm:sharp@0.33.1')).default;
    } catch (importError) {
      console.warn(`[Image Optimization] Sharp library not available, using original image:`, importError);
      return file;
    }
    
    // Process the image and convert to WebP with quality optimization
    const webpBuffer = await sharp(arrayBuffer)
      .webp({ 
        quality: 85, // Good balance between quality and file size
        effort: 4    // Compression effort (0-6, higher = smaller file but slower)
      })
      .toBuffer();
    
    const blob = new Blob([webpBuffer], { type: 'image/webp' });
    
    return blob;
  } catch (error) {
    console.error(`[Image Optimization] Failed to convert ${file.name} to WebP:`, error);
    console.error(`[Image Optimization] Error details:`, error.message, error.stack);
    // Fall back to original file if conversion fails
    return file;
  }
}

// Upload media file (requires auth)
app.post("/media/upload", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }

    // Optimize image if necessary (converts to WebP)
    const optimizedFile = await optimizeImage(file);
    
    // Check if file was converted to WebP
    const isWebP = optimizedFile.type === 'image/webp';

    // Generate unique filename with correct extension
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 15);
    const ext = isWebP ? 'webp' : file.name.split('.').pop();
    const filename = `${timestamp}-${randomStr}.${ext}`;
    const mediaId = `media-${timestamp}-${randomStr}`;

    // Upload to Supabase Storage with correct content type
    const { data, error } = await supabase.storage
      .from('make-c6f59878-media')
      .upload(filename, optimizedFile, {
        contentType: isWebP ? 'image/webp' : file.type,
        cacheControl: '3600', // 1 hour cache - allows updates to appear faster
      });

    if (error) {
      console.error('Upload error:', error);
      return c.json({ error: 'Failed to upload file' }, 500);
    }

    // Get public URL since bucket is public
    const { data: publicUrlData } = supabase.storage
      .from('make-c6f59878-media')
      .getPublicUrl(filename);

    // Persist metadata to database
    const mediaMetadata = {
      id: mediaId,
      filename,
      originalName: file.name,
      url: publicUrlData.publicUrl,
      type: isWebP ? 'image/webp' : file.type,
      size: optimizedFile.size,
      userId: user.id,
      uploadedAt: new Date().toISOString(),
      optimized: isWebP
    };

    await kv.set(`media:${mediaId}`, mediaMetadata);

    // Update content version to invalidate cache
    await updateContentVersion();

    return c.json({
      success: true,
      id: mediaId,
      filename,
      url: publicUrlData.publicUrl,
      type: isWebP ? 'image/webp' : file.type
    });
  } catch (err) {
    console.error('Upload error:', err);
    return c.json({ error: "Failed to upload file" }, 500);
  }
});

// Delete media file (requires auth)
app.delete("/media/:filename", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const filename = c.req.param('filename');

    const { error } = await supabase.storage
      .from('make-c6f59878-media')
      .remove([filename]);

    if (error) {
      console.error('Delete error:', error);
      return c.json({ error: 'Failed to delete file' }, 500);
    }

    // Update content version to invalidate cache
    await updateContentVersion();

    return c.json({ success: true });
  } catch (err) {
    console.error('Delete error:', err);
    return c.json({ error: "Failed to delete file" }, 500);
  }
});

// Get all uploaded media files (requires auth)
app.get("/media", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const mediaFiles = await kv.getByPrefix('media:');
    
    return c.json({ media: mediaFiles });
  } catch (err) {
    console.error('Error fetching media:', err);
    return c.json({ error: "Failed to fetch media" }, 500);
  }
});

// Translate content endpoint (for auto-translation)
app.post("/translate", async (c) => {
  try {
    const { text, targetLang } = await c.req.json();

    if (!text) {
      return c.json({ error: 'Text is required' }, 400);
    }

    const translated = await translateText(text, targetLang || 'ro');
    return c.json({ translated });
  } catch (err) {
    console.error('Translation error:', err);
    return c.json({ error: "Failed to translate text" }, 500);
  }
});

// Translate an entire object (recursively translates all string values)
app.post("/translate-object", async (c) => {
  try {
    const { content, targetLang } = await c.req.json();

    if (!content || typeof content !== 'object') {
      return c.json({ error: 'Content object is required' }, 400);
    }

    // Import translateObject from translate.tsx
    const { translateObject } = await import('./translate.tsx');
    const translated = await translateObject(content, targetLang || 'ro');
    return c.json({ translated });
  } catch (err) {
    console.error('Object translation error:', err);
    return c.json({ error: "Failed to translate object" }, 500);
  }
});

// ── AI (Claude) endpoints: automated translation + content generation ──
app.get("/ai/status", (c) => {
  return c.json({ hasKey: hasAIKey() });
});

// Translate an object's string values between EN/RO with Claude (structure-preserving).
app.post("/ai/translate", async (c) => {
  try {
    if (!hasAIKey()) return c.json({ error: "AI key not configured" }, 400);
    const { content, targetLang } = await c.req.json();
    if (!content || typeof content !== "object") {
      return c.json({ error: "Content object is required" }, 400);
    }
    const translated = await aiTranslate(content, targetLang === "en" ? "en" : "ro");
    return c.json({ translated });
  } catch (err) {
    console.error("[AI] translate error:", err);
    return c.json({ error: String(err?.message || err) }, 500);
  }
});

// Generate a full model content set (EN+RO + card fields) styled after existing models.
app.post("/ai/generate-model", async (c) => {
  try {
    if (!hasAIKey()) return c.json({ error: "AI key not configured" }, 400);
    const body = await c.req.json();
    if (!body?.name) return c.json({ error: "name is required" }, 400);
    const result = await aiGenerateModel({
      name: body.name,
      brief: body.brief,
      size: body.size,
      dimensions: body.dimensions,
      references: Array.isArray(body.references) ? body.references : [],
    });
    return c.json({ result });
  } catch (err) {
    console.error("[AI] generate-model error:", err);
    return c.json({ error: String(err?.message || err) }, 500);
  }
});

app.post("/ai/generate-field", async (c) => {
  try {
    if (!hasAIKey()) return c.json({ error: "AI key not configured" }, 400);
    const body = await c.req.json();
    if (!body?.label) return c.json({ error: "label is required" }, 400);
    const text = await aiGenerateField({
      label: body.label,
      context: body.context,
      current: body.current,
      multiline: !!body.multiline,
    });
    return c.json({ text });
  } catch (err) {
    console.error("[AI] generate-field error:", err);
    return c.json({ error: String(err?.message || err) }, 500);
  }
});

// Send email endpoint - supports both formats:
// Format A (new): { to, subject, html } - pre-formatted email from frontend
// Format B (legacy): { name, email, phone, ... } - raw form fields
app.post("/send-email", async (c) => {
  try {
    const body = await c.req.json();

    // Format A: Pre-formatted email (from updated frontend send-email.ts)
    if (body.to && body.subject && body.html) {
      await sendEmail({
        to: body.to,
        subject: body.subject,
        html: body.html,
      });
      return c.json({ success: true, message: "Email sent successfully" });
    }

    // Format B: Legacy form fields
    const { name, email, phone, location, type, modelName, configuration, message } = body;

    if (!name || !email || !phone) {
      return c.json({ error: 'Name, email, and phone are required' }, 400);
    }

    const emailHtml = `
      <h2>New Inquiry from Tinypods Website</h2>
      <p><strong>Model:</strong> ${modelName || 'Not specified'}</p>
      <p><strong>Configuration:</strong> ${configuration || 'Not specified'}</p>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Phone:</strong> ${phone}</p>
      <p><strong>Delivery Location:</strong> ${location || 'Not specified'}</p>
      <p><strong>Project Type:</strong> ${type || 'Not specified'}</p>
      <p><strong>Additional Message:</strong></p>
      <p>${message || 'No message provided'}</p>
    `;

    await sendEmail({
      to: 'octavian.dumitrescu@gmail.com',
      subject: `New Request from Tinypods - ${new Date().toLocaleString()}`,
      html: emailHtml,
      from: 'New Tinypods Lead <onboarding@resend.dev>'
    });
    
    const leadId = `lead:${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const leadData = {
      id: leadId,
      name,
      email,
      phone,
      location: location || '',
      additionalInfo: message || '',
      projectType: type || '',
      modelName: modelName || 'Not specified',
      configuration: configuration || 'Not specified',
      submittedAt: new Date().toISOString(),
      emailSent: true,
      status: 'new'
    };
    
    await kv.set(leadId, leadData);

    await notifyLeadWhatsApp({ name, email, phone, location, modelName, configuration, message, source: 'send-email' });

    return c.json({ success: true, leadId });
  } catch (err) {
    console.error('Email sending error:', err);
    return c.json({ error: `Failed to send email: ${err.message}` }, 500);
  }
});

// Diagnostic: reports whether the WhatsApp secret is visible to this instance
// (does NOT expose the key value). Used to confirm the redeploy picked it up.
app.get("/whatsapp/status", (c) => {
  const key = Deno.env.get("CALLMEBOT_API_KEY")?.trim();
  return c.json({
    hasKey: !!key,
    keyLength: key ? key.length : 0,
    notifyNumber: Deno.env.get("WHATSAPP_NOTIFY_NUMBER") || "40752109002 (default)",
  });
});

// WhatsApp lead notification endpoint.
// Body: { name, email, phone, location, modelName, configuration, message, source }
// Best-effort: always returns 200 with a { sent } flag so lead capture never fails.
app.post("/notify-whatsapp", async (c) => {
  try {
    const lead = await c.req.json().catch(() => ({}));
    const result = await notifyLeadWhatsApp(lead);
    return c.json({ success: true, ...result });
  } catch (err: any) {
    console.error('[WhatsApp] notify-whatsapp error:', err?.message || err);
    // Never fail the caller — the lead is already saved elsewhere.
    return c.json({ success: false, sent: false, error: err?.message || String(err) });
  }
});

// Send email endpoint V2 - FIXED MESSAGE FIELD
app.post("/send-email-v2", async (c) => {
  try {
    const body = await c.req.json();
    const { name, email, phone, location, type, modelName, configuration, message } = body;

    if (!name || !email || !phone) {
      return c.json({ error: 'Name, email, and phone are required' }, 400);
    }

    // Build email HTML - USING MESSAGE FIELD
    const emailHtml = `
      <h2>🎯 V2 FIXED - New Inquiry from Tinypods Website</h2>
      <p><strong>Model:</strong> ${modelName || 'Not specified'}</p>
      <p><strong>Configuration:</strong> ${configuration || 'Not specified'}</p>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Phone:</strong> ${phone}</p>
      <p><strong>Delivery Location:</strong> ${location || 'Not specified'}</p>
      <p><strong>Project Type:</strong> ${type || 'Not specified'}</p>
      <p><strong>Customer Message:</strong></p>
      <p style="background: #f0f0f0; padding: 10px;">${message || 'No message provided'}</p>
    `;

    const result = await sendEmail({
      to: 'octavian.dumitrescu@gmail.com',
      subject: `✅ V2 FIXED - New Tinypods Request`,
      html: emailHtml,
      from: 'New Tinypods Lead <onboarding@resend.dev>'
    });
    
    // Store lead in database - USING MESSAGE FIELD
    const leadId = `lead:${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const leadData = {
      id: leadId,
      name,
      email,
      phone,
      location: location || '',
      additionalInfo: message || '', // USING MESSAGE FIELD
      projectType: type || '',
      modelName: modelName || 'Not specified',
      configuration: configuration || 'Not specified',
      submittedAt: new Date().toISOString(),
      emailSent: true,
      status: 'new'
    };
    
    await kv.set(leadId, leadData);

    await notifyLeadWhatsApp({ name, email, phone, location, modelName, configuration, message, source: 'send-email-v2' });

    return c.json({ success: true, result, leadId });
  } catch (err) {
    console.error('Email sending error:', err);
    return c.json({ error: `Failed to send email: ${err.message}` }, 500);
  }
});

// Cache version endpoints
app.get("/cache/version", async (c) => {
  try {
    const version = await kv.get('cache:version');
    return c.json({ version: version || Date.now().toString() });
  } catch (err) {
    return c.json({ version: Date.now().toString() });
  }
});

app.put("/cache/version", async (c) => {
  try {
    const { version } = await c.req.json();
    await kv.set('cache:version', version);
    return c.json({ success: true, version });
  } catch (err) {
    return c.json({ error: 'Failed to update cache version' }, 500);
  }
});

// POST /cache/version – used by CacheTestPanel to invalidate cache
app.post("/cache/version", async (c) => {
  try {
    const version = Date.now().toString();
    await kv.set('cache:version', version);
    await kv.set('content:version', version);
    return c.json({ success: true, version, message: 'Cache invalidated' });
  } catch (err) {
    return c.json({ error: 'Failed to invalidate cache' }, 500);
  }
});

// Contact form endpoint
app.post("/contact", async (c) => {
  try {
    const { name, email, phone, message, type } = await c.req.json();

    if (!name || !email || !message) {
      return c.json({ error: 'Name, email, and message are required' }, 400);
    }

    // Build email HTML
    const emailHtml = `
      <h2>New Contact Form Submission from Tinypods Website</h2>
      <p><strong>Type:</strong> ${type || 'General Inquiry'}</p>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
      <p><strong>Message:</strong></p>
      <p>${message}</p>
    `;

    const result = await sendEmail({
      to: 'octavian.dumitrescu@gmail.com',
      subject: 'New Contact Form Submission - Tinypods',
      html: emailHtml,
      from: 'New Tinypods Lead <onboarding@resend.dev>'
    });
    
    // Store as lead in database
    const leadId = `lead:${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const leadData = {
      id: leadId,
      name,
      email,
      phone: phone || '',
      location: '',
      additionalInfo: message,
      modelName: 'General Inquiry',
      configuration: 'N/A',
      submittedAt: new Date().toISOString(),
      emailSent: true,
      status: 'new'
    };
    
    await kv.set(leadId, leadData);

    await notifyLeadWhatsApp({ name, email, phone, message, modelName: 'General Inquiry', source: 'contact' });

    return c.json({ success: true, result, leadId });
  } catch (err) {
    console.error('Contact form error:', err);
    return c.json({ error: `Failed to send message: ${err.message}` }, 500);
  }
});

// Test email configuration endpoint
app.get("/test-email-config", async (c) => {
  try {
    const apiKey = Deno.env.get('RESEND_API_KEY');
    
    // Try a simple test call to Resend
    if (apiKey) {
      const trimmedKey = apiKey.trim();
      
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${trimmedKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'onboarding@resend.dev',
          to: 'octavian.dumitrescu@gmail.com',
          subject: 'Test from Tinypods',
          html: '<p>This is a test email to verify the API key works.</p>',
        }),
      });
      
      const responseText = await response.text();
      
      return c.json({
        hasResendKey: true,
        keyExists: !!apiKey,
        resendKeyLength: apiKey.length,
        keyLength: apiKey.length,
        keyPreview: `${apiKey.substring(0, 10)}...`,
        resendStatus: response.status,
        resendResponse: responseText
      });
    }
    
    return c.json({
      hasResendKey: false,
      keyExists: false,
      error: 'RESEND_API_KEY not found in environment'
    });
  } catch (err) {
    console.error('[Test] Error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Get all leads (requires auth)
app.get("/leads", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Wrap auth check in try-catch to prevent error stack traces
    let user;
    try {
      const { data, error: authError } = await supabase.auth.getUser(accessToken);
      user = data?.user;
      if (!user || authError) {
        return c.json({ error: 'Unauthorized' }, 401);
      }
    } catch (authErr) {
      // Silent auth failure - token is invalid
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const leads = await kv.getByPrefix('lead:');
    
    // Sort by submission date (newest first)
    leads.sort((a, b) => {
      const dateA = new Date(a.submittedAt).getTime();
      const dateB = new Date(b.submittedAt).getTime();
      return dateB - dateA;
    });
    
    return c.json({ leads });
  } catch (err) {
    console.error('[Leads] Error fetching leads:', err);
    return c.json({ error: "Failed to fetch leads" }, 500);
  }
});

// Delete a lead (requires auth)
app.delete("/leads/:leadId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const leadId = c.req.param('leadId');
    
    await kv.del(leadId);
    
    return c.json({ success: true });
  } catch (err) {
    console.error('[Leads] Error deleting lead:', err);
    return c.json({ error: "Failed to delete lead" }, 500);
  }
});

// Update lead status (requires auth)
app.patch("/leads/:leadId/status", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const leadId = c.req.param('leadId');
    
    const body = await c.req.json();
    const { status } = body;

    const ALLOWED_STATUSES = ['new', 'attempted', 'contacted', 'qualified', 'won', 'lost'];
    if (!status || !ALLOWED_STATUSES.includes(status)) {
      return c.json({ error: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}` }, 400);
    }
    
    const existingLead = await kv.get(leadId);
    if (!existingLead) {
      return c.json({ error: 'Lead not found' }, 404);
    }

    const updatedLead = {
      ...existingLead,
      status,
      updatedAt: new Date().toISOString()
    };

    await kv.set(leadId, updatedLead);
    
    return c.json({ success: true, lead: updatedLead });
  } catch (err) {
    console.error('[Leads] Error updating lead status:', err);
    console.error('[Leads] Error stack:', err.stack);
    return c.json({ error: `Failed to update lead status: ${err.message}` }, 500);
  }
});

// Retry sending email for a lead (requires auth)
app.post("/leads/:leadId/email", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];

    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const leadId = c.req.param('leadId');
    const lead = await kv.get(leadId);

    if (!lead) {
      return c.json({ error: 'Lead not found' }, 404);
    }

    // Build email from lead data
    const emailHtml = `
      <h2>Lead Inquiry from Tinypods Website (Resent)</h2>
      <p><strong>Name:</strong> ${lead.name || 'N/A'}</p>
      <p><strong>Email:</strong> ${lead.email || 'N/A'}</p>
      <p><strong>Phone:</strong> ${lead.phone || 'N/A'}</p>
      <p><strong>Location:</strong> ${lead.location || 'N/A'}</p>
      <p><strong>Model:</strong> ${lead.modelName || 'N/A'}</p>
      <p><strong>Configuration:</strong> ${lead.configuration || 'N/A'}</p>
      <p><strong>Message:</strong></p>
      <p>${lead.additionalInfo || lead.message || 'No message'}</p>
      <hr>
      <p><small>Originally submitted: ${lead.submittedAt || lead.createdAt || 'Unknown'}</small></p>
    `;

    await sendEmail({
      to: 'octavian.dumitrescu@gmail.com',
      subject: `Tinypods Lead (Resent) - ${lead.name || 'Unknown'}`,
      html: emailHtml,
      from: 'New Tinypods Lead <onboarding@resend.dev>'
    });

    // Update lead to mark email as sent
    const updatedLead = {
      ...lead,
      emailSent: true,
      emailResentAt: new Date().toISOString()
    };
    await kv.set(leadId, updatedLead);

    return c.json({ success: true, message: 'Email resent successfully' });
  } catch (err) {
    console.error('[Leads] Error resending email:', err);
    return c.json({ error: `Failed to resend email: ${err.message}` }, 500);
  }
});

// Create test lead (requires auth) - FOR TESTING ONLY
app.post("/leads/test", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // Create a test lead
    const leadId = `lead:${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const testLead = {
      id: leadId,
      name: 'Test Customer',
      email: 'test@example.com',
      phone: '+40 123 456 789',
      location: 'Bucharest, Romania',
      additionalInfo: 'This is a test lead created from the admin panel to verify the leads system is working correctly.',
      projectType: 'Residential',
      modelName: 'Black Star',
      configuration: 'Turnkey - €28,000 (VAT included)',
      submittedAt: new Date().toISOString(),
      emailSent: false,
      status: 'new'
    };
    
    await kv.set(leadId, testLead);
    
    return c.json({ success: true, lead: testLead });
  } catch (err) {
    console.error('[Leads] Error creating test lead:', err);
    return c.json({ error: `Failed to create test lead: ${err.message}` }, 500);
  }
});

// Optimize all existing images (requires auth)
app.post("/media/optimize-all", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (!user || authError) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    // Get all media files from database
    const mediaFiles = await kv.getByPrefix('media:');
    
    const results = {
      total: mediaFiles.length,
      processed: 0,
      skipped: 0,
      errors: 0,
      details: []
    };

    for (const media of mediaFiles) {
      try {
        const filename = media.filename;
        const fileType = media.type;
        
        // Skip if not an image or if it's an SVG
        if (!fileType?.startsWith('image/') || fileType === 'image/svg+xml') {
          results.skipped++;
          results.details.push({ filename, status: 'skipped', reason: 'Not an optimizable image type' });
          continue;
        }
        
        // Download the file from Supabase Storage
        const { data: fileData, error: downloadError } = await supabase.storage
          .from('make-c6f59878-media')
          .download(filename);

        if (downloadError || !fileData) {
          console.error(`[Image Optimization] Error downloading ${filename}:`, downloadError);
          results.errors++;
          results.details.push({ filename, status: 'error', reason: 'Download failed' });
          continue;
        }

        // Get file size before optimization
        const originalSize = fileData.size;

        // Convert Blob to File object for optimization
        const file = new File([fileData], filename, { type: fileType });
        
        // Optimize the image
        const optimizedFile = await optimizeImage(file);
        
        // Check if optimization actually reduced the size
        const optimizedSize = optimizedFile.size;
        const savings = originalSize - optimizedSize;
        const savingsPercent = ((savings / originalSize) * 100).toFixed(2);

        // Only re-upload if there's a meaningful size reduction (more than 5%)
        if (savings > 0 && (savings / originalSize) > 0.05) {
          // Upload the optimized version (replace the original)
          const { error: uploadError } = await supabase.storage
            .from('make-c6f59878-media')
            .update(filename, optimizedFile, {
              contentType: fileType,
              cacheControl: '3600',
              upsert: true
            });

          if (uploadError) {
            console.error(`[Image Optimization] Error uploading optimized ${filename}:`, uploadError);
            results.errors++;
            results.details.push({ filename, status: 'error', reason: 'Upload failed' });
            continue;
          }

          // Update metadata with optimization info
          const updatedMetadata = {
            ...media,
            originalSize: originalSize,
            optimizedSize: optimizedSize,
            optimizedAt: new Date().toISOString(),
            savings: savings,
            savingsPercent: savingsPercent
          };
          
          await kv.set(`media:${media.id.replace('media:', '')}`, updatedMetadata);
          
          results.processed++;
          results.details.push({ 
            filename, 
            status: 'optimized', 
            originalSize, 
            optimizedSize, 
            savings, 
            savingsPercent 
          });
        } else {
          results.skipped++;
          results.details.push({ filename, status: 'skipped', reason: 'No significant size reduction' });
        }

      } catch (err) {
        console.error(`[Image Optimization] Error processing file:`, err);
        results.errors++;
        results.details.push({ filename: media.filename, status: 'error', reason: err.message });
      }
    }
    
    return c.json({ 
      success: true, 
      message: 'Optimization complete',
      results 
    });
  } catch (err) {
    console.error('[Image Optimization] Bulk optimization error:', err);
    return c.json({ error: `Failed to optimize images: ${err.message}` }, 500);
  }
});

// ── Cloudinary cleanup endpoints ──────────────────────────────────────────────

/** SHA-1 hex digest (used for Cloudinary signed requests). */
async function sha1Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function requireAuth(c: any): Promise<boolean> {
  const accessToken = c.req.header("Authorization")?.split(" ")[1];
  if (!accessToken) return false;
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  return !!user && !error;
}

/**
 * Delete files from the Supabase "media" storage bucket (service role).
 * Body: { paths: string[] }  e.g. ["cms/123_abc.webp"]
 */
app.post("/cloudinary/delete-storage", async (c) => {
  try {
    if (!(await requireAuth(c))) return c.json({ error: "Unauthorized" }, 401);

    const { paths } = await c.req.json();
    if (!Array.isArray(paths) || paths.length === 0) {
      return c.json({ error: "No paths provided" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Remove in batches of 100 (Supabase limit per call)
    let removed = 0;
    const errors: string[] = [];
    for (let i = 0; i < paths.length; i += 100) {
      const batch = paths.slice(i, i + 100);
      const { data, error } = await supabase.storage.from("media").remove(batch);
      if (error) {
        errors.push(error.message);
      } else {
        removed += data?.length ?? batch.length;
      }
    }

    return c.json({ ok: errors.length === 0, removed, errors });
  } catch (err: any) {
    console.error("delete-storage error:", err);
    return c.json({ error: err.message }, 500);
  }
});

/**
 * Destroy assets on Cloudinary (signed). Secret read from env, never the client.
 * Body: { publicIds: string[], cloudName: string, apiKey: string }
 */
app.post("/cloudinary/destroy", async (c) => {
  try {
    if (!(await requireAuth(c))) return c.json({ error: "Unauthorized" }, 401);

    const { publicIds, cloudName, apiKey } = await c.req.json();
    const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET");

    if (!apiSecret) {
      return c.json({ error: "CLOUDINARY_API_SECRET is not configured on the server." }, 400);
    }
    if (!cloudName || !apiKey) {
      return c.json({ error: "Missing cloudName or apiKey." }, 400);
    }
    if (!Array.isArray(publicIds) || publicIds.length === 0) {
      return c.json({ error: "No publicIds provided" }, 400);
    }

    let destroyed = 0;
    const failed: { publicId: string; reason: string }[] = [];

    for (const publicId of publicIds) {
      try {
        const timestamp = Math.floor(Date.now() / 1000);
        // Cloudinary signature: SHA1 of sorted params (public_id, timestamp) + api_secret
        const signature = await sha1Hex(
          `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`,
        );
        const form = new FormData();
        form.append("public_id", publicId);
        form.append("timestamp", String(timestamp));
        form.append("api_key", apiKey);
        form.append("signature", signature);

        const resp = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
          { method: "POST", body: form },
        );
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data.result === "ok") {
          destroyed++;
        } else {
          failed.push({ publicId, reason: data.result ?? data?.error?.message ?? `HTTP ${resp.status}` });
        }
      } catch (e: any) {
        failed.push({ publicId, reason: e.message });
      }
    }

    return c.json({ ok: failed.length === 0, destroyed, failed });
  } catch (err: any) {
    console.error("cloudinary/destroy error:", err);
    return c.json({ error: err.message }, 500);
  }
});

// ── Cloudinary migration helpers (used by the CMS Media CDN tool) ────────────

// List all image files in Supabase Storage media/cms bucket.
app.get("/cloudinary/list-storage", async (c) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: files, error } = await supabase.storage
      .from("media")
      .list("cms", { limit: 1000, sortBy: { column: "created_at", order: "asc" } });

    if (error) {
      console.log("list-storage error:", error.message);
      return c.json({ error: error.message }, 500);
    }

    const projectId = Deno.env.get("SUPABASE_URL")?.match(/https:\/\/([^.]+)\./)?.[1] ?? "";
    const imageFiles = (files ?? [])
      .filter((f) => f.name && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(f.name))
      .map((f) => ({
        name: f.name,
        size: f.metadata?.size ?? 0,
        supabaseUrl: `https://${projectId}.supabase.co/storage/v1/object/public/media/cms/${f.name}`,
      }));

    return c.json({ files: imageFiles, total: imageFiles.length });
  } catch (e: any) {
    console.log("list-storage exception:", e.message);
    return c.json({ error: e.message }, 500);
  }
});

// Save / merge Cloudinary URL map into KV store.
app.post("/cloudinary/save-map", async (c) => {
  try {
    const body = await c.req.json();
    const incoming: Record<string, string> = body.urlMap ?? {};
    const existing: Record<string, string> = (await kv.get("cloudinary:url-map")) ?? {};
    const merged = { ...existing, ...incoming };
    await kv.set("cloudinary:url-map", merged);
    return c.json({ ok: true, total: Object.keys(merged).length });
  } catch (e: any) {
    console.log("save-map error:", e.message);
    return c.json({ error: e.message }, 500);
  }
});

// Get the current Cloudinary URL map.
app.get("/cloudinary/get-map", async (c) => {
  try {
    const map = (await kv.get("cloudinary:url-map")) ?? {};
    return c.json({ urlMap: map, total: Object.keys(map).length });
  } catch (e: any) {
    return c.json({ error: e.message }, 500);
  }
});

// Serve with path prefix stripping.
// Supabase Edge Functions gateway strips /functions/v1/ but keeps the function
// name as a prefix.  e.g. a request to
//   /functions/v1/make-server-c6f59878/health
// arrives at the Deno handler as /make-server-c6f59878/health.
// Our Hono routes are defined as /health, /send-email, etc., so we need to
// strip the function-name prefix before Hono tries to match.
Deno.serve((req: Request) => {
  const url = new URL(req.url);

  // Strip known prefixes (most-specific first)
  const prefixes = [
    `/functions/v1/${FUNCTION_NAME}`,
    `/${FUNCTION_NAME}`,
  ];

  for (const prefix of prefixes) {
    if (url.pathname.startsWith(prefix)) {
      url.pathname = url.pathname.slice(prefix.length) || '/';
      return app.fetch(new Request(url.toString(), req));
    }
  }

  // No prefix found — path is already clean
  return app.fetch(req);
});