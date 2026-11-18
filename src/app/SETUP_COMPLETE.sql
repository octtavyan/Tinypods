-- =====================================================================
-- TINYPODS CMS - COMPLETE DATABASE SETUP
-- =====================================================================
-- Run this ONCE in the Supabase SQL Editor:
-- https://supabase.com/dashboard/project/dxmhvjyiuidbtwamsuqv/sql/new
--
-- This script does EVERYTHING:
--   1. Creates the kv_store table (if not exists) with key as PRIMARY KEY
--   2. Fixes any existing table to add UNIQUE constraint on key
--   3. Cleans up duplicate rows from previous broken upserts
--   4. Enables RLS with proper read/write policies
--   5. Creates the media storage bucket with upload policies
--   6. Seeds ALL pages and ALL sections with bilingual content
--   7. Uses ON CONFLICT so it's safe to run multiple times
--
-- After running this, ALL CMS data will be persisted and editable.
-- =====================================================================

-- =====================================================================
-- STEP 1: ENSURE TABLE EXISTS WITH PROPER STRUCTURE
-- =====================================================================

-- Create table if it doesn't exist
CREATE TABLE IF NOT EXISTS kv_store_c6f59878 (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- If table already exists but key is NOT the primary key, fix it:
-- First clean up any duplicate keys
DELETE FROM kv_store_c6f59878 a
USING kv_store_c6f59878 b
WHERE a.key = b.key AND a.ctid < b.ctid;

-- Add unique constraint if missing (won't error if PK already provides it)
DO $$
BEGIN
  -- Check if key already has a unique or primary key constraint
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conrelid = 'kv_store_c6f59878'::regclass 
    AND (contype = 'u' OR contype = 'p')
    AND EXISTS (
      SELECT 1 FROM pg_attribute 
      WHERE attrelid = 'kv_store_c6f59878'::regclass 
      AND attname = 'key'
      AND attnum = ANY(conkey)
    )
  ) THEN
    ALTER TABLE kv_store_c6f59878 ADD CONSTRAINT kv_store_c6f59878_key_unique UNIQUE (key);
    RAISE NOTICE 'Added UNIQUE constraint on key column';
  ELSE
    RAISE NOTICE 'Key column already has unique/primary constraint - OK';
  END IF;
END $$;

-- Add updated_at column if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'kv_store_c6f59878' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE kv_store_c6f59878 ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
END $$;

-- Create trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_kv_store_updated_at ON kv_store_c6f59878;
CREATE TRIGGER update_kv_store_updated_at
  BEFORE UPDATE ON kv_store_c6f59878
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================================
-- STEP 2: ENABLE RLS WITH PROPER POLICIES
-- =====================================================================

ALTER TABLE kv_store_c6f59878 ENABLE ROW LEVEL SECURITY;

-- Public read access (website needs to read CMS content)
DROP POLICY IF EXISTS "Allow public read access" ON kv_store_c6f59878;
CREATE POLICY "Allow public read access" 
  ON kv_store_c6f59878 
  FOR SELECT 
  TO anon
  USING (true);

-- Authenticated read access
DROP POLICY IF EXISTS "Allow authenticated read access" ON kv_store_c6f59878;
CREATE POLICY "Allow authenticated read access" 
  ON kv_store_c6f59878 
  FOR SELECT 
  TO authenticated
  USING (true);

-- Authenticated write access (admin CMS panel)
DROP POLICY IF EXISTS "Allow authenticated write access" ON kv_store_c6f59878;
CREATE POLICY "Allow authenticated write access" 
  ON kv_store_c6f59878 
  FOR ALL 
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Public lead submissions (forms need to save leads)
DROP POLICY IF EXISTS "Allow public lead submissions" ON kv_store_c6f59878;
CREATE POLICY "Allow public lead submissions" 
  ON kv_store_c6f59878 
  FOR INSERT 
  TO anon
  WITH CHECK (key LIKE 'lead:%');

-- Public lead updates (to mark email as sent)
DROP POLICY IF EXISTS "Allow public lead updates" ON kv_store_c6f59878;
CREATE POLICY "Allow public lead updates" 
  ON kv_store_c6f59878 
  FOR UPDATE 
  TO anon
  USING (key LIKE 'lead:%')
  WITH CHECK (key LIKE 'lead:%');

-- =====================================================================
-- STEP 3: SETUP MEDIA STORAGE BUCKET
-- =====================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  true,
  52428800,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'video/mp4', 'video/webm'];

-- Public read for media files
DROP POLICY IF EXISTS "Public read access for media" ON storage.objects;
CREATE POLICY "Public read access for media"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'media');

-- Authenticated upload
DROP POLICY IF EXISTS "Authenticated upload for media" ON storage.objects;
CREATE POLICY "Authenticated upload for media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'media');

-- Authenticated update
DROP POLICY IF EXISTS "Authenticated update for media" ON storage.objects;
CREATE POLICY "Authenticated update for media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'media');

-- Authenticated delete
DROP POLICY IF EXISTS "Authenticated delete for media" ON storage.objects;
CREATE POLICY "Authenticated delete for media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'media');

-- =====================================================================
-- STEP 4: SEED ALL CMS DATA (uses ON CONFLICT to be safe to re-run)
-- =====================================================================

-- ─── PAGES ───────────────────────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('page:landing-page', '{"id":"landing-page","slug":"landing-page","title":"Landing Page","createdAt":"2024-01-01T00:00:00.000Z"}'),
('page:black-star-detail', '{"id":"black-star-detail","slug":"black-star-detail","title":"Black Star Detail","createdAt":"2024-01-01T00:00:00.000Z"}'),
('page:bunky-detail', '{"id":"bunky-detail","slug":"bunky-detail","title":"Bunky Detail","createdAt":"2024-01-01T00:00:00.000Z"}'),
('page:faq-page', '{"id":"faq-page","slug":"faq-page","title":"FAQ Page","createdAt":"2024-01-01T00:00:00.000Z"}'),
('page:about-page', '{"id":"about-page","slug":"about-page","title":"About Page","createdAt":"2024-01-01T00:00:00.000Z"}'),
('page:contact-page', '{"id":"contact-page","slug":"contact-page","title":"Contact Page","createdAt":"2024-01-01T00:00:00.000Z"}'),
('page:terms-page', '{"id":"terms-page","slug":"terms-page","title":"Terms & Conditions","createdAt":"2024-01-01T00:00:00.000Z"}'),
('page:privacy-page', '{"id":"privacy-page","slug":"privacy-page","title":"Privacy Policy","createdAt":"2024-01-01T00:00:00.000Z"}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Hero Section ──────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:hero-section', '{
  "id":"landing-page:hero-section",
  "pageId":"landing-page",
  "sectionName":"Hero Section",
  "content_en":{
    "heading":"modern quality solutions",
    "subheading":"design-driven homes for modern life style",
    "media":[]
  },
  "content_ro":{
    "heading":"soluții moderne de calitate",
    "subheading":"case cu design pentru un stil de viață modern"
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Models Section ────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:models-section', '{
  "id":"landing-page:models-section",
  "pageId":"landing-page",
  "sectionName":"Models Section",
  "content_en":{
    "model1":{
      "name":"Black Star",
      "size":"32 sqm",
      "dimensions":"3.2m by 10m by 3.2m in height",
      "description":"specifically build for your Garden Office/Air Bnb/Tiny Living",
      "buttonText":"Discover",
      "image":[]
    },
    "model2":{
      "name":"Bunkie",
      "size":"18 sqm",
      "dimensions":"3.2m by 5m by 3.2m in height",
      "description":"specifically build for your Garden Office/Air Bnb/Tiny Living",
      "buttonText":"Discover",
      "image":[]
    }
  },
  "content_ro":{
    "model1":{
      "name":"Black Star",
      "size":"32 mp",
      "dimensions":"3.2m pe 10m pe 3.2m înălțime",
      "description":"construit special pentru Biroul din Grădină/Air Bnb/Locuință Mică",
      "buttonText":"Descoperă"
    },
    "model2":{
      "name":"Bunkie",
      "size":"18 mp",
      "dimensions":"3.2m pe 5m pe 3.2m înălțime",
      "description":"construit special pentru Biroul din Grădină/Air Bnb/Locuință Mică",
      "buttonText":"Descoperă"
    }
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Move In 8 Weeks Section ──────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:move-in-8-weeks-section', '{
  "id":"landing-page:move-in-8-weeks-section",
  "pageId":"landing-page",
  "sectionName":"Move In 8 Weeks Section",
  "content_en":{
    "heading":"Move in 8 weeks",
    "description":"No heavy construction, no stress, after is fabricated offsite we will delivered it to your location and place in position in 1 day!",
    "image":[],
    "step1Title":"Prefabrication",
    "step1Description":"Built with precision in 60 days",
    "step2Title":"Transport",
    "step2Description":"Delivered to you in 2 days.",
    "step3Title":"Delivery",
    "step3Description":"Ready to move-in in 3 days."
  },
  "content_ro":{
    "heading":"Mutare în 8 săptămâni",
    "description":"Fără construcții grele, fără stres, după ce este fabricată în afara șantierului o livrăm la locația dvs. și o amplasăm în poziție într-o zi!",
    "step1Title":"Prefabricare",
    "step1Description":"Construit cu precizie în 60 de zile",
    "step2Title":"Transport",
    "step2Description":"Livrat la dvs. în 2 zile.",
    "step3Title":"Livrare",
    "step3Description":"Gata de mutare în 3 zile."
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Radical Efficiency Section ────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:radical-efficiency-section', '{
  "id":"landing-page:radical-efficiency-section",
  "pageId":"landing-page",
  "sectionName":"Radical Efficiency Section",
  "content_en":{
    "heading":"Radical \nefficiency",
    "description":"Your comfort is guaranteed by using insulating close cell foam with a coefficient of 0.021W/(m.K)0.021 higher than stone wool that is normally used in construction and of course with superb humidity protection since it forms a complete film with no gaps and is water resistant by default",
    "image":[],
    "feature1":{"title":"Closed Cell Foam insulation","description":"The strictest German efficiency standard for your home."},
    "feature2":{"title":"Consumption reduced up to 95%","description":"On heating and cooling energy, through ultra-efficient design."},
    "feature3":{"title":"Energy Independent","description":"Energy demand of just 15 kWh/sqm/year vs. the 350 kWh/sqm/year EU average."},
    "backgroundColor":"#060606",
    "textColor":"white"
  },
  "content_ro":{
    "heading":"Eficiență\nradicală",
    "description":"Confortul dvs. este garantat prin utilizarea spumei izolatoare cu celule închise cu un coeficient de 0.021W/(m.K) mai mare decât vata minerală folosită în mod normal în construcții și bineînțeles cu protecție superioară împotriva umidității deoarece formează un film complet fără goluri și este rezistent la apă",
    "feature1":{"title":"Izolație cu spumă cu celule închise","description":"Cel mai strict standard german de eficiență pentru casa ta."},
    "feature2":{"title":"Consum redus cu până la 95%","description":"La energia de încălzire și răcire, prin design ultra-eficient."},
    "feature3":{"title":"Independent energetic","description":"Cerere de energie de doar 15 kWh/mp/an vs. media UE de 350 kWh/mp/an."}
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Clean Modern Perfect Section ──────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:clean-modern-perfect-section', '{
  "id":"landing-page:clean-modern-perfect-section",
  "pageId":"landing-page",
  "sectionName":"Clean Modern Perfect Section",
  "content_en":{
    "heading":"Clean Modern\nPerfect",
    "description":"We spend over 80% of our lives indoors. You deserve a healthy environment, and Modular actively protects you from 98% organic materials to smart-filtered ventilation. Discover why it matters.",
    "image":[]
  },
  "content_ro":{
    "heading":"Curat Modern\nPerfect",
    "description":"Petrecem peste 80% din viață în interior. Meriți un mediu sănătos, iar Modular te protejează activ de la 98% materiale organice la ventilație inteligentă filtrată. Descoperă de ce contează."
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Metal Structure Section ───────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:metal-structure-section', '{
  "id":"landing-page:metal-structure-section",
  "pageId":"landing-page",
  "sectionName":"Metal Structure Section",
  "content_en":{
    "heading":"Metal structure\nwith independent chasis",
    "description":"Choose your family''s safety. Modular uses organic materials to reduce CO2 and create a natural environment for your loved ones. Breathe better. Live better.",
    "image":[],
    "feature1":{"title":"337T CO2 saved per house","description":"Choose sustainably for the future of your family and the planet."},
    "feature2":{"title":"98% natural materials","description":"Healthier air for your family, lasting quality."},
    "feature3":{"title":"EPD Certificate","description":"Built to thrive according to Europe''s strictest sustainability calculation."},
    "backgroundColor":"#f1f1f1",
    "textColor":"#14171c"
  },
  "content_ro":{
    "heading":"Structură metalică\ncu șasiu independent",
    "description":"Alege siguranța familiei tale. Modular folosește materiale organice pentru a reduce CO2 și a crea un mediu natural pentru cei dragi. Respiră mai bine. Trăiește mai bine.",
    "feature1":{"title":"337T CO2 economisit per casă","description":"Alege sustenabil pentru viitorul familiei tale și al planetei."},
    "feature2":{"title":"98% materiale naturale","description":"Aer mai sănătos pentru familia ta, calitate durabilă."},
    "feature3":{"title":"Certificat EPD","description":"Construit să prospereze conform celui mai strict calcul european de sustenabilitate."}
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Air Quality Section ───────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:air-quality-section', '{
  "id":"landing-page:air-quality-section",
  "pageId":"landing-page",
  "sectionName":"Air Quality Section",
  "content_en":{
    "image":[],
    "feature1":{"title":"Continuous air filtration","description":"Modular eliminates 99% of dust and allergens."},
    "feature2":{"title":"Optimal oxygen level","description":"Increases productivity by up to 70%."},
    "feature3":{"title":"Recharge","description":"Air quality improves sleep by up to 70%."}
  },
  "content_ro":{
    "feature1":{"title":"Filtrare continuă a aerului","description":"Modular elimină 99% din praf și alergeni."},
    "feature2":{"title":"Nivel optim de oxigen","description":"Crește productivitatea cu până la 70%."},
    "feature3":{"title":"Reîncărcare","description":"Calitatea aerului îmbunătățește somnul cu până la 70%."}
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Secure & Intelligent Section ─────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:secure--intelligent-section', '{
  "id":"landing-page:secure--intelligent-section",
  "pageId":"landing-page",
  "sectionName":"Secure & Intelligent Section",
  "content_en":{
    "heading":"Secure & Intelligent",
    "description":"TINYPODS puts your wellness first. Wide windows link you with the outdoors, innovative lighting and blinds cater to your requirements and is defining the place to call your home",
    "image":[]
  },
  "content_ro":{
    "heading":"Sigur și Inteligent",
    "description":"TINYPODS pune bunăstarea ta pe primul loc. Ferestrele largi te conectează cu exteriorul, iluminatul inovator și jaluzelele se adaptează cerințelor tale și definesc locul pe care îl numești acasă"
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Sound Insulation Section ─────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:sound-insulation-section', '{
  "id":"landing-page:sound-insulation-section",
  "pageId":"landing-page",
  "sectionName":"Sound Insulation Section",
  "content_en":{
    "image":[],
    "feature1":{"title":"Amazing sound insulation","description":"By design the insulation and top quality windows create complete tranquillity."},
    "feature2":{"title":"AI automations","description":"Velux system, AC and smart locks included in turnkey models"},
    "feature3":{"title":"Heat recovery ventilation","description":"For a healthy environment in which you do not need to open the windows"}
  },
  "content_ro":{
    "feature1":{"title":"Izolație fonică extraordinară","description":"Prin design, izolația și ferestrele de top creează liniște completă."},
    "feature2":{"title":"Automatizări AI","description":"Sistem Velux, AC și încuietori inteligente incluse în modelele la cheie"},
    "feature3":{"title":"Ventilație cu recuperare de căldură","description":"Pentru un mediu sănătos în care nu trebuie să deschizi ferestrele"}
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Architecture Section ─────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:architecture-section', '{
  "id":"landing-page:architecture-section",
  "pageId":"landing-page",
  "sectionName":"Architecture Section",
  "content_en":{
    "heading":"Architecture",
    "description":"Complete architectural project with detailed construction structures/installations for every approval needed by the authorities",
    "image1":[],
    "image2":[],
    "feature1":{"title":"No classic foundation needed","description":"Our models can be placed on ground screws. It''s faster, cheaper & reliable"},
    "feature2":{"title":"Easily expandable","description":"Different configurations that can be extended in the future"},
    "feature3":{"title":"Relocation","description":"You need to move someplace else? Why not take your home with you?"}
  },
  "content_ro":{
    "heading":"Arhitectură",
    "description":"Proiect arhitectural complet cu structuri de construcție/instalații detaliate pentru fiecare aprobare necesară de autorități",
    "feature1":{"title":"Nu este nevoie de fundație clasică","description":"Modelele noastre pot fi amplasate pe șuruburi de sol. Este mai rapid, mai ieftin și fiabil"},
    "feature2":{"title":"Ușor de extins","description":"Configurații diferite care pot fi extinse în viitor"},
    "feature3":{"title":"Relocare","description":"Trebuie să te muți în altă parte? De ce să nu iei casa cu tine?"}
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Discover Section ─────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:discover-section', '{
  "id":"landing-page:discover-section",
  "pageId":"landing-page",
  "sectionName":"Discover Section",
  "content_en":{
    "heading":"Discover the\nmodels",
    "subheading":"DOWNLOAD",
    "description":"We have transparent prices and configuration right here",
    "buttonText":"Discover",
    "image":[]
  },
  "content_ro":{
    "heading":"Descoperă\nmodelele",
    "subheading":"DESCARCĂ",
    "description":"Avem prețuri transparente și configurație chiar aici",
    "buttonText":"Descoperă"
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── LANDING PAGE: Footer Section ───────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:landing-page:footer-section', '{
  "id":"landing-page:footer-section",
  "pageId":"landing-page",
  "sectionName":"Footer Section",
  "content_en":{
    "companyName":"TINYPODS",
    "email":"hello@tinypods.ro",
    "phone":"+40 752 109 002",
    "copyrightText":"© 2025 All rights reserved.",
    "legalInfo":"TINYPODS S.R.L ; VAT50508421 ; (EUID): ROONRC.J2024019956002",
    "aboutLink":"About Us",
    "termsLink":"Terms & Conditions",
    "privacyLink":"Privacy Policy",
    "navigationColumns":[]
  },
  "content_ro":{
    "companyName":"TINYPODS",
    "email":"hello@tinypods.ro",
    "phone":"+40 752 109 002",
    "copyrightText":"© 2025 Toate drepturile rezervate.",
    "legalInfo":"TINYPODS S.R.L ; CUI 50508421 ; (EUID): ROONRC.J2024019956002",
    "aboutLink":"Despre noi",
    "termsLink":"Termeni și Condiții",
    "privacyLink":"Politica de Confidențialitate"
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── BLACK STAR DETAIL PAGE ─────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:black-star-detail:model-details', '{
  "id":"black-star-detail:model-details",
  "pageId":"black-star-detail",
  "sectionName":"Model Details",
  "content_en":{
    "name":"Blackstar",
    "baseStructurePrice":"€16,529",
    "baseStructurePriceVat":"€20,000",
    "turnkeyPrice":"€24,793",
    "turnkeyPriceVat":"€30,000",
    "mainImage":[],
    "galleryImages":[],
    "timelineImage":[],
    "specs":"26 sqm\n\nSteel Frame - 1.4 mm zinc plated for anticorrosion, strong durability, weight-bearing steel fabrication is 30% to 50% lighter than a wooden equivalent, highly resistant to fire, pest resistance and moisture proof\n\n9 cm Polyurethane Insulation (closed cell) - rigid foam, with a high density of approximately 30-40 kg/m3 and presents an excellent thermal conductivity coefficient, located around the value of 0.021 W/(m.K)",
    "details":"18.000 BTU Ac inverter VIVAX - hidden in the wall with 360 degrees air draft with individual controls, works from -20 to +50 heat and cool wifi ready for smart home, night mode\n\n6 chambers Salamander profiles - Salamander GreenEvolution 76 MD PREMIUM (3 gaskets), profiles made in Germany",
    "baseStructureTitle":"Base structure",
    "baseStructureItems":["Metal chassis and walls","Close cell foam insulation","Electrical and plumbing","Salamander tri-panel anti-reflective windows","OSB interior finish"],
    "turnkeyTitle":"Turnkey",
    "turnkeyItems":["Turnkey","Metal chassis and walls","Close cell foam insulation","Electrical and plumbing","Salamander tri-panel anti-reflective windows","OSB interior finish","Fully equipped bathroom","MDF walls","AC/Boiler with wifi","Interior/exterior lights and outlets","Laminated Floors","Additional Velux windows are available"],
    "askForInfoButton":"Ask for more info",
    "timelineStep1Title":"Prefabrication",
    "timelineStep1Description":"Built with precision in 60 days",
    "timelineStep2Title":"Transport",
    "timelineStep2Description":"Delivered to you in 2 days.",
    "timelineStep3Title":"Delivery",
    "timelineStep3Description":"Ready to move-in in 3 days."
  },
  "content_ro":{
    "name":"Blackstar",
    "specs":"26 mp\n\nCadru de Oțel - 1.4 mm zincat pentru anticoroziune, durabilitate puternică, fabricația din oțel este cu 30% până la 50% mai ușoară decât un echivalent din lemn, foarte rezistent la foc, la dăunători și impermeabil\n\n9 cm Izolație din Poliuretan (celule închise) - spumă rigidă, cu o densitate ridicată de aproximativ 30-40 kg/m3 și prezintă un excelent coeficient de conductivitate termică, de ~0.021 W/(m.K)",
    "details":"18.000 BTU AC inverter VIVAX - ascuns în perete cu curent de aer la 360 de grade cu controale individuale, funcționează de la -20 la +50 încălzire și răcire gata pentru smart home, mod de noapte\n\n6 camere profile Salamander - Salamander GreenEvolution 76 MD PREMIUM (3 garnituri), profile fabricate în Germania",
    "baseStructureTitle":"Structură de bază",
    "baseStructureItems":["Șasiu metalic și pereți","Izolație din spumă cu celule închise","Instalații electrice și sanitare","Ferestre Salamander tri-panel anti-reflective","Finisaj interior OSB"],
    "turnkeyTitle":"La cheie",
    "turnkeyItems":["La cheie","Șasiu metalic și pereți","Izolație din spumă cu celule închise","Instalații electrice și sanitare","Ferestre Salamander tri-panel anti-reflective","Finisaj interior OSB","Baie complet echipată","Pereți MDF","AC/Boiler cu wifi","Lumini interioare/exterioare și prize","Pardoseli laminate","Ferestre Velux suplimentare disponibile"],
    "askForInfoButton":"Solicită mai multe informații",
    "timelineStep1Title":"Prefabricare",
    "timelineStep1Description":"Construit cu precizie în 60 de zile",
    "timelineStep2Title":"Transport",
    "timelineStep2Description":"Livrat la dvs. în 2 zile.",
    "timelineStep3Title":"Livrare",
    "timelineStep3Description":"Gata de mutare în 3 zile."
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── BUNKY DETAIL PAGE ──────────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:bunky-detail:model-details', '{
  "id":"bunky-detail:model-details",
  "pageId":"bunky-detail",
  "sectionName":"Model Details",
  "content_en":{
    "name":"Bunky",
    "baseStructurePrice":"€12,000",
    "baseStructurePriceVat":"€14,520",
    "turnkeyPrice":"€18,000",
    "turnkeyPriceVat":"€21,780",
    "mainImage":[],
    "galleryImages":[],
    "timelineImage":[],
    "specs":"18 sqm\n\nSteel Frame - 1.4 mm zinc plated for anticorrosion, strong durability, weight-bearing steel fabrication is 30% to 50% lighter than a wooden equivalent, highly resistant to fire, pest resistance and moisture proof\n\n9 cm Polyurethane Insulation (closed cell) - rigid foam, with a high density of approximately 30-40 kg/m3 and presents an excellent thermal conductivity coefficient, located around the value of 0.021 W/(m.K)",
    "details":"12.000 BTU Ac inverter VIVAX - hidden in the wall with 360 degrees air draft with individual controls, works from -20 to +50 heat and cool wifi ready for smart home, night mode\n\n6 chambers Salamander profiles - Salamander GreenEvolution 76 MD PREMIUM (3 gaskets), profiles made in Germany",
    "baseStructureTitle":"Base structure",
    "baseStructureItems":["Metal chassis and walls","Close cell foam insulation","Electrical and plumbing","Salamander tri-panel anti-reflective windows","OSB interior finish"],
    "turnkeyTitle":"Turnkey",
    "turnkeyItems":["Turnkey","Metal chassis and walls","Close cell foam insulation","Electrical and plumbing","Salamander tri-panel anti-reflective windows","OSB interior finish","Fully equipped bathroom","MDF walls","AC/Boiler with wifi","Interior/exterior lights and outlets","Laminated Floors","Additional Velux windows are available"],
    "askForInfoButton":"Ask for more info",
    "timelineStep1Title":"Prefabrication",
    "timelineStep1Description":"Built with precision in 60 days",
    "timelineStep2Title":"Transport",
    "timelineStep2Description":"Delivered to you in 2 days.",
    "timelineStep3Title":"Delivery",
    "timelineStep3Description":"Ready to move-in in 3 days."
  },
  "content_ro":{
    "name":"Bunky",
    "specs":"18 mp\n\nCadru de Oțel - 1.4 mm zincat pentru anticoroziune, durabilitate puternică, fabricația din oțel este cu 30% până la 50% mai ușoară decât un echivalent din lemn, foarte rezistent la foc, la dăunători și impermeabil\n\n9 cm Izolație din Poliuretan (celule închise) - spumă rigidă, cu o densitate ridicată de aproximativ 30-40 kg/m3 și prezintă un excelent coeficient de conductivitate termică, de ~0.021 W/(m.K)",
    "details":"12.000 BTU AC inverter VIVAX - ascuns în perete cu curent de aer la 360 de grade cu controale individuale, funcționează de la -20 la +50 încălzire și răcire gata pentru smart home, mod de noapte\n\n6 camere profile Salamander - Salamander GreenEvolution 76 MD PREMIUM (3 garnituri), profile fabricate în Germania",
    "baseStructureTitle":"Structură de bază",
    "baseStructureItems":["Șasiu metalic și pereți","Izolație din spumă cu celule închise","Instalații electrice și sanitare","Ferestre Salamander tri-panel anti-reflective","Finisaj interior OSB"],
    "turnkeyTitle":"La cheie",
    "turnkeyItems":["La cheie","Șasiu metalic și pereți","Izolație din spumă cu celule închise","Instalații electrice și sanitare","Ferestre Salamander tri-panel anti-reflective","Finisaj interior OSB","Baie complet echipată","Pereți MDF","AC/Boiler cu wifi","Lumini interioare/exterioare și prize","Pardoseli laminate","Ferestre Velux suplimentare disponibile"],
    "askForInfoButton":"Solicită mai multe informații",
    "timelineStep1Title":"Prefabricare",
    "timelineStep1Description":"Construit cu precizie în 60 de zile",
    "timelineStep2Title":"Transport",
    "timelineStep2Description":"Livrat la dvs. în 2 zile.",
    "timelineStep3Title":"Livrare",
    "timelineStep3Description":"Gata de mutare în 3 zile."
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── ABOUT PAGE ─────────────────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:about-page:about-section', '{
  "id":"about-page:about-section",
  "pageId":"about-page",
  "sectionName":"About Section",
  "content_en":{
    "heroTitle":"About us",
    "heroSubtitle":"Building the future\nof living",
    "heroDescription":"TINYPODS is a Romanian company dedicated to manufacturing high-quality modular homes. We combine innovative design with sustainable materials to create homes that are efficient, beautiful, and built to last.",
    "heroImageLeft":[],
    "heroImageRight":[],
    "showroomTitle":"Visit our showroom",
    "showroomDescription":"Come and see our models in person. Our showroom is open for visits by appointment.",
    "showroomPhone":"+40 752 109 002",
    "galleryTitle":"Gallery",
    "galleryImages":[],
    "factoryTitle":"Our Factory",
    "factoryDescription":"TINYPODS Factory",
    "factoryLocation":"Str. Bisericii nr. 5, Movilita, Romania",
    "mapLatitude":"44.6316",
    "mapLongitude":"26.4769"
  },
  "content_ro":{
    "heroTitle":"Despre noi",
    "heroSubtitle":"Construim viitorul\nlocuinței",
    "heroDescription":"TINYPODS este o companie românească dedicată fabricării de case modulare de înaltă calitate. Combinăm designul inovator cu materiale sustenabile pentru a crea case eficiente, frumoase și construite să dureze.",
    "showroomTitle":"Vizitează showroom-ul nostru",
    "showroomDescription":"Vino și vezi modelele noastre în persoană. Showroom-ul nostru este deschis vizitelor cu programare.",
    "galleryTitle":"Galerie",
    "factoryTitle":"Fabrica noastră",
    "factoryDescription":"Fabrica TINYPODS"
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── FAQ PAGE ───────────────────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:faq-page:faq-section', '{
  "id":"faq-page:faq-section",
  "pageId":"faq-page",
  "sectionName":"FAQ Section",
  "content_en":{
    "title":"Frequently Asked Questions",
    "subtitle":"Everything you need to know about TINYPODS modular homes",
    "faqs":[
      {"question":"What is a modular home?","answer":"A modular home is a prefabricated building that consists of repeated sections called modules. These modules are individually constructed in a factory setting and then delivered to the intended site of use."},
      {"question":"How long does it take to build?","answer":"Our modular homes are built in approximately 8 weeks. The prefabrication process takes about 60 days in our factory, followed by 2 days of transport and 3 days for on-site placement and final connections."},
      {"question":"Do I need a foundation?","answer":"No classic foundation is needed. Our models can be placed on ground screws. It''s faster, cheaper, and reliable. This also means the home can be relocated if needed."},
      {"question":"What insulation do you use?","answer":"We use 9cm Polyurethane closed cell foam insulation with a thermal conductivity coefficient of 0.021 W/(m.K), which is significantly better than standard stone wool insulation."},
      {"question":"Can the home be relocated?","answer":"Yes! One of the great advantages of our modular homes is that they can be relocated. Since they sit on ground screws rather than a permanent foundation, moving is possible."},
      {"question":"What is included in the base structure price?","answer":"The base structure includes: metal chassis and walls, closed cell foam insulation, electrical and plumbing, Salamander tri-panel anti-reflective windows, and OSB interior finish."},
      {"question":"What is included in the turnkey price?","answer":"The turnkey package includes everything in the base structure plus: fully equipped bathroom, MDF walls, AC/Boiler with wifi, interior/exterior lights and outlets, laminated floors, and optional Velux windows."},
      {"question":"Where is your factory located?","answer":"Our factory is located at Str. Bisericii nr. 5, Movilita, Romania. You can visit our showroom by appointment - contact us at +40 752 109 002."},
      {"question":"Do you deliver internationally?","answer":"Yes, we can deliver our modular homes internationally. Transport costs will vary depending on the destination. Contact us for a detailed quote."},
      {"question":"What warranties do you offer?","answer":"We provide comprehensive warranties on our modular homes covering structural integrity, insulation performance, and installed equipment. Contact us for details."}
    ]
  },
  "content_ro":{
    "title":"Întrebări frecvente",
    "subtitle":"Tot ce trebuie să știți despre casele modulare TINYPODS",
    "faqs":[
      {"question":"Ce este o casă modulară?","answer":"O casă modulară este o clădire prefabricată care constă din secțiuni repetate numite module. Aceste module sunt construite individual într-o fabrică și apoi livrate la locul de utilizare."},
      {"question":"Cât durează construcția?","answer":"Casele noastre modulare sunt construite în aproximativ 8 săptămâni. Procesul de prefabricare durează aproximativ 60 de zile în fabrica noastră, urmat de 2 zile de transport și 3 zile pentru amplasare."},
      {"question":"Am nevoie de o fundație?","answer":"Nu este nevoie de o fundație clasică. Modelele noastre pot fi amplasate pe șuruburi de sol. Este mai rapid, mai ieftin și fiabil."},
      {"question":"Ce izolație folosiți?","answer":"Folosim izolație din spumă poliuretanică cu celule închise de 9cm, cu un coeficient de conductivitate termică de 0.021 W/(m.K), semnificativ mai bun decât izolația standard."},
      {"question":"Poate fi relocată casa?","answer":"Da! Unul dintre marile avantaje ale caselor noastre modulare este că pot fi relocate. Deoarece stau pe șuruburi de sol, mutarea este posibilă."},
      {"question":"Ce este inclus în prețul structurii de bază?","answer":"Structura de bază include: șasiu metalic și pereți, izolație din spumă cu celule închise, instalații electrice și sanitare, ferestre Salamander tri-panel anti-reflective și finisaj interior OSB."},
      {"question":"Ce este inclus în prețul la cheie?","answer":"Pachetul la cheie include tot ce este în structura de bază plus: baie complet echipată, pereți MDF, AC/Boiler cu wifi, lumini interioare/exterioare și prize, pardoseli laminate și ferestre Velux opționale."},
      {"question":"Unde este fabrica voastră?","answer":"Fabrica noastră este situată la Str. Bisericii nr. 5, Movilita, România. Puteți vizita showroom-ul nostru cu programare - contactați-ne la +40 752 109 002."},
      {"question":"Livrați internațional?","answer":"Da, putem livra casele noastre modulare internațional. Costurile de transport variază în funcție de destinație. Contactați-ne pentru o ofertă detaliată."},
      {"question":"Ce garanții oferiți?","answer":"Oferim garanții complete pentru casele noastre modulare care acoperă integritatea structurală, performanța izolației și echipamentele instalate. Contactați-ne pentru detalii."}
    ]
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── TERMS PAGE ─────────────────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:terms-page:terms-section', '{
  "id":"terms-page:terms-section",
  "pageId":"terms-page",
  "sectionName":"Terms Section",
  "content_en":{
    "title":"Terms & Conditions",
    "intro":"Terms and Conditions of Use\n\nLast updated: January 2025\n\n1. GENERAL PROVISIONS\n\nThese Terms and Conditions govern the use of the TINYPODS website and the purchase of modular homes manufactured by TINYPODS S.R.L.\n\nBy accessing this website, you agree to be bound by these Terms and Conditions.\n\n2. COMPANY INFORMATION\n\nCompany: TINYPODS S.R.L\nVAT: 50508421\nEUID: ROONRC.J2024019956002\nAddress: Str. Bisericii nr. 5, Movilita, Romania\nEmail: hello@tinypods.ro\nPhone: +40 752 109 002\n\n3. PRODUCTS AND SERVICES\n\nTINYPODS manufactures and sells modular homes. All prices displayed on the website include VAT unless otherwise stated.\n\n4. ORDERING AND PAYMENT\n\nOrders can be placed through our website or by contacting us directly. Payment terms are agreed upon at the time of order confirmation.\n\n5. DELIVERY\n\nDelivery times are estimates and may vary. Standard delivery includes transport to your location and placement on prepared ground.\n\n6. WARRANTY\n\nAll TINYPODS products come with a manufacturer warranty. Specific warranty terms are provided with each product.\n\n7. LIMITATION OF LIABILITY\n\nTINYPODS shall not be liable for any indirect damages arising from the use of our products or services.\n\n8. GOVERNING LAW\n\nThese terms shall be governed by Romanian law.\n\n9. CONTACT\n\nFor any questions, contact us at hello@tinypods.ro."
  },
  "content_ro":{
    "title":"Termeni și Condiții",
    "intro":"Termeni și Condiții de Utilizare\n\nUltima actualizare: Ianuarie 2025\n\n1. DISPOZIȚII GENERALE\n\nAcești Termeni și Condiții reglementează utilizarea site-ului TINYPODS și achiziționarea caselor modulare fabricate de TINYPODS S.R.L.\n\nPrin accesarea acestui site, sunteți de acord cu acești Termeni și Condiții.\n\n2. INFORMAȚII COMPANIE\n\nCompania: TINYPODS S.R.L\nCUI: 50508421\nEUID: ROONRC.J2024019956002\nAdresa: Str. Bisericii nr. 5, Movilita, România\nEmail: hello@tinypods.ro\nTelefon: +40 752 109 002\n\n3. PRODUSE ȘI SERVICII\n\nTINYPODS fabrică și vinde case modulare. Toate prețurile afișate pe site includ TVA.\n\n4. COMANDARE ȘI PLATĂ\n\nComenzile pot fi plasate prin site-ul nostru sau contactându-ne direct.\n\n5. LIVRARE\n\nTimpii de livrare sunt estimativi. Livrarea standard include transportul la locația dvs. și amplasarea pe terenul pregătit.\n\n6. GARANȚIE\n\nToate produsele TINYPODS au garanție de producător.\n\n7. LIMITAREA RĂSPUNDERII\n\nTINYPODS nu va fi răspunzător pentru daune indirecte.\n\n8. LEGEA APLICABILĂ\n\nAcești termeni sunt reglementați de legislația română.\n\n9. CONTACT\n\nPentru orice întrebări, contactați-ne la hello@tinypods.ro."
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── PRIVACY PAGE ───────────────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:privacy-page:privacy-section', '{
  "id":"privacy-page:privacy-section",
  "pageId":"privacy-page",
  "sectionName":"Privacy Section",
  "content_en":{
    "title":"Privacy Policy",
    "intro":"Privacy Policy\n\nLast updated: January 2025\n\n1. INTRODUCTION\n\nTINYPODS S.R.L is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information.\n\n2. DATA CONTROLLER\n\nCompany: TINYPODS S.R.L\nVAT: 50508421\nEUID: ROONRC.J2024019956002\nAddress: Str. Bisericii nr. 5, Movilita, Romania\nEmail: hello@tinypods.ro\nPhone: +40 752 109 002\n\n3. INFORMATION WE COLLECT\n\nWe may collect: contact information (name, email, phone) when you submit our contact form, technical data through cookies, and communication preferences.\n\n4. HOW WE USE YOUR INFORMATION\n\nWe use your personal information to respond to inquiries, process orders, send relevant communications, improve our website, and comply with legal obligations.\n\n5. LEGAL BASIS FOR PROCESSING\n\nWe process your data based on: consent, performance of a contract, legitimate interest, and legal obligation.\n\n6. DATA SHARING\n\nWe do not sell your personal information. We may share data with service providers and legal authorities when required.\n\n7. YOUR RIGHTS\n\nUnder GDPR, you have the right to access, rectify, delete, restrict, port your data, and object to processing. Contact us at hello@tinypods.ro.\n\n8. COOKIES\n\nOur website uses cookies to enhance your browsing experience.\n\n9. CONTACT\n\nFor any questions about this Privacy Policy, please contact us at hello@tinypods.ro."
  },
  "content_ro":{
    "title":"Politica de Confidențialitate",
    "intro":"Politica de Confidențialitate\n\nUltima actualizare: Ianuarie 2025\n\n1. INTRODUCERE\n\nTINYPODS S.R.L se angajează să vă protejeze confidențialitatea.\n\n2. OPERATOR DE DATE\n\nCompania: TINYPODS S.R.L\nCUI: 50508421\nEUID: ROONRC.J2024019956002\nAdresa: Str. Bisericii nr. 5, Movilita, România\nEmail: hello@tinypods.ro\nTelefon: +40 752 109 002\n\n3. INFORMAȚII PE CARE LE COLECTĂM\n\nPutem colecta: informații de contact (nume, email, telefon) la completarea formularului de contact, date tehnice prin cookie-uri și preferințe de comunicare.\n\n4. CUM UTILIZĂM INFORMAȚIILE\n\nUtilizăm informațiile dumneavoastră pentru a răspunde la întrebări, procesa comenzi, trimite comunicări relevante, îmbunătăți site-ul și ne conforma obligațiilor legale.\n\n5. BAZA LEGALĂ\n\nPrelucrăm datele pe baza: consimțământului, executării unui contract, interesului legitim și obligației legale.\n\n6. PARTAJAREA DATELOR\n\nNu vindem informațiile dumneavoastră personale.\n\n7. DREPTURILE DUMNEAVOASTRĂ\n\nConform GDPR, aveți dreptul de a accesa, rectifica, șterge, restricționa, porta datele și de a obiecta la prelucrare. Contactați-ne la hello@tinypods.ro.\n\n8. COOKIE-URI\n\nSite-ul nostru folosește cookie-uri pentru a îmbunătăți experiența de navigare.\n\n9. CONTACT\n\nPentru orice întrebări, contactați-ne la hello@tinypods.ro."
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── CONTACT PAGE ───────────────────────────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) VALUES
('section:contact-page:contact-section', '{
  "id":"contact-page:contact-section",
  "pageId":"contact-page",
  "sectionName":"Contact Section",
  "content_en":{
    "title":"Contact Us",
    "subtitle":"Get in touch with us for any inquiries about our modular homes",
    "formTitle":"Send us a message",
    "address":"Str. Bisericii nr. 5, Movilita, Romania",
    "phone":"+40 752 109 002",
    "email":"hello@tinypods.ro",
    "mapLatitude":"44.6316",
    "mapLongitude":"26.4769"
  },
  "content_ro":{
    "title":"Contactați-ne",
    "subtitle":"Contactați-ne pentru orice întrebări despre casele noastre modulare",
    "formTitle":"Trimiteți-ne un mesaj",
    "address":"Str. Bisericii nr. 5, Movilita, Romania",
    "phone":"+40 752 109 002",
    "email":"hello@tinypods.ro",
    "mapLatitude":"44.6316",
    "mapLongitude":"26.4769"
  }
}')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ─── CONTENT VERSION (cache invalidation) ────────────────────────────
INSERT INTO kv_store_c6f59878 (key, value) 
VALUES ('content:version', to_jsonb(extract(epoch from now()) * 1000))
ON CONFLICT (key) DO UPDATE SET value = to_jsonb(extract(epoch from now()) * 1000);

-- =====================================================================
-- STEP 5: VERIFICATION - Show everything that was created
-- =====================================================================
SELECT 
  key,
  CASE 
    WHEN key LIKE 'page:%' THEN 'PAGE'
    WHEN key LIKE 'section:%' THEN 'SECTION'
    WHEN key = 'content:version' THEN 'VERSION'
    ELSE 'OTHER'
  END as type,
  CASE 
    WHEN key LIKE 'section:%' THEN (value->>'sectionName')
    WHEN key LIKE 'page:%' THEN (value->>'title')
    ELSE key
  END as name,
  updated_at
FROM kv_store_c6f59878 
WHERE key LIKE 'page:%' OR key LIKE 'section:%' OR key = 'content:version'
ORDER BY 
  CASE 
    WHEN key LIKE 'page:%' THEN 1
    WHEN key LIKE 'section:landing%' THEN 2
    WHEN key LIKE 'section:black%' THEN 3
    WHEN key LIKE 'section:bunky%' THEN 4
    WHEN key LIKE 'section:about%' THEN 5
    WHEN key LIKE 'section:faq%' THEN 6
    WHEN key LIKE 'section:terms%' THEN 7
    WHEN key LIKE 'section:privacy%' THEN 8
    WHEN key LIKE 'section:contact%' THEN 9
    ELSE 10
  END,
  key;

-- Show RLS policies
SELECT policyname, roles, cmd 
FROM pg_policies 
WHERE tablename = 'kv_store_c6f59878';

-- Show storage bucket
SELECT id, name, public FROM storage.buckets WHERE id = 'media';

-- Show total record count
SELECT COUNT(*) as total_records FROM kv_store_c6f59878;