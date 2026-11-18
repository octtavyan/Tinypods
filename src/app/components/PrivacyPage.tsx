import { useState, useEffect } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactModal } from "./ContactModal";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { Skeleton, SkeletonText, SkeletonHeading } from "./ui/skeleton";

interface PrivacyContent {
  title?: string;
  intro?: string; // This is the correct field name from CMS
}

export function PrivacyPage() {
  const { language } = useLanguage();
  const [content, setContent] = useState<PrivacyContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [showContactModal, setShowContactModal] = useState(false);

  // Default fallback content
  const defaultContent: PrivacyContent = {
    title: language === 'en' ? 'Privacy Policy' : 'Politica de Confidențialitate',
    intro: language === 'en'
      ? `Privacy Policy

Last updated: January 2025

1. INTRODUCTION

TINYPODS S.R.L ("we", "us", or "our") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information when you visit our website or interact with our services.

2. DATA CONTROLLER

Company: TINYPODS S.R.L
VAT: 50508421
EUID: ROONRC.J2024019956002
Address: Str. Bisericii nr. 5, Movilita, Romania
Email: hello@tinypods.ro
Phone: +40 752 109 002

3. INFORMATION WE COLLECT

We may collect the following types of information:
- Contact information (name, email address, phone number) when you submit our contact form
- Technical data (IP address, browser type, device information) through cookies and analytics
- Communication preferences

4. HOW WE USE YOUR INFORMATION

We use your personal information to:
- Respond to your inquiries and provide customer support
- Process orders and deliver our products
- Send you relevant communications about our products and services
- Improve our website and user experience
- Comply with legal obligations

5. LEGAL BASIS FOR PROCESSING

We process your personal data based on:
- Your consent (for marketing communications)
- Performance of a contract (for order processing)
- Legitimate interest (for improving our services)
- Legal obligation (for tax and regulatory compliance)

6. DATA SHARING

We do not sell your personal information. We may share your data with:
- Service providers who help us operate our business
- Legal authorities when required by law

7. DATA RETENTION

We retain your personal data for as long as necessary to fulfill the purposes described in this policy, unless a longer retention period is required by law.

8. YOUR RIGHTS

Under GDPR, you have the right to:
- Access your personal data
- Rectify inaccurate data
- Request deletion of your data
- Restrict processing of your data
- Data portability
- Object to processing

To exercise these rights, please contact us at hello@tinypods.ro.

9. COOKIES

Our website uses cookies to enhance your browsing experience. You can manage your cookie preferences through your browser settings.

10. CHANGES TO THIS POLICY

We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated revision date.

11. CONTACT

For any questions about this Privacy Policy, please contact us at hello@tinypods.ro.`
      : `Politica de Confidențialitate

Ultima actualizare: Ianuarie 2025

1. INTRODUCERE

TINYPODS S.R.L ("noi" sau "al nostru") se angajează să vă protejeze confidențialitatea. Această Politică de Confidențialitate explică modul în care colectăm, utilizăm și protejăm informațiile dumneavoastră personale atunci când vizitați site-ul nostru sau interacționați cu serviciile noastre.

2. OPERATOR DE DATE

Compania: TINYPODS S.R.L
CUI: 50508421
EUID: ROONRC.J2024019956002
Adresa: Str. Bisericii nr. 5, Movilita, România
Email: hello@tinypods.ro
Telefon: +40 752 109 002

3. INFORMAȚII PE CARE LE COLECTĂM

Putem colecta următoarele tipuri de informații:
- Informații de contact (nume, adresă de email, număr de telefon) când completați formularul de contact
- Date tehnice (adresă IP, tip de browser, informații despre dispozitiv) prin cookie-uri și analize
- Preferințe de comunicare

4. CUM UTILIZĂM INFORMAȚIILE DUMNEAVOASTRĂ

Utilizăm informațiile dumneavoastră personale pentru a:
- Răspunde la întrebările dumneavoastră și a oferi suport clienți
- Procesa comenzi și livra produsele noastre
- Trimite comunicări relevante despre produsele și serviciile noastre
- Îmbunătăți site-ul și experiența utilizatorilor
- Ne conforma obligațiilor legale

5. BAZA LEGALĂ PENTRU PRELUCRARE

Prelucrăm datele dumneavoastră personale pe baza:
- Consimțământului dumneavoastră (pentru comunicări de marketing)
- Executarea unui contract (pentru procesarea comenzilor)
- Interes legitim (pentru îmbunătățirea serviciilor noastre)
- Obligație legală (pentru conformitate fiscală și regulatorie)

6. PARTAJAREA DATELOR

Nu vindem informațiile dumneavoastră personale. Putem partaja datele dumneavoastră cu:
- Furnizori de servicii care ne ajută să operăm afacerea
- Autorități legale când este cerut de lege

7. PĂSTRAREA DATELOR

Păstrăm datele dumneavoastră personale atât timp cât este necesar pentru a îndeplini scopurile descrise în această politică, cu excepția cazului în care o perioadă mai lungă de păstrare este cerută de lege.

8. DREPTURILE DUMNEAVOASTRĂ

Conform GDPR, aveți dreptul de a:
- Accesa datele dumneavoastră personale
- Rectifica datele inexacte
- Solicita ștergerea datelor dumneavoastră
- Restricționa prelucrarea datelor dumneavoastră
- Portabilitatea datelor
- Obiecta la prelucrare

Pentru a exercita aceste drepturi, vă rugăm să ne contactați la hello@tinypods.ro.

9. COOKIE-URI

Site-ul nostru folosește cookie-uri pentru a îmbunătăți experiența de navigare. Puteți gestiona preferințele de cookie-uri prin setările browserului dumneavoastră.

10. MODIFICĂRI ALE ACESTEI POLITICI

Putem actualiza această Politică de Confidențialitate din când în când. Orice modificări vor fi postate pe această pagină cu o dată de revizuire actualizată.

11. CONTACT

Pentru orice întrebări despre această Politică de Confidențialitate, vă rugăm să ne contactați la hello@tinypods.ro.`
  };

  useEffect(() => {
    const loadContent = async () => {
      try {
        // Only load Privacy section - model prices loaded by shared context
        const sectionData = await getSection("privacy-page", "Privacy Section");
        
        if (sectionData) {
          const localizedContent = getLocalizedContent(sectionData, language);
          setContent(localizedContent as PrivacyContent);
        } else {
          // Use defaults when no CMS data
          setContent(defaultContent);
        }
      } catch (err) {
        console.error("Error loading privacy:", err);
        setContent(defaultContent);
      } finally {
        setLoading(false);
      }
    };
    
    loadContent();
  }, [language]);

  return (
    <div className="min-h-screen bg-[#060606] flex flex-col">
      <Header currentPage="privacy" />
      
      <main className="flex-1 bg-[#060606] pt-[100px] pb-16">
        <div className="max-w-[900px] mx-auto px-4 sm:px-6 md:px-8">
          {loading ? (
            // Skeleton loading state
            <>
              <div className="mb-12">
                <SkeletonHeading className="h-14 w-2/3 mb-4 bg-white/20" />
              </div>
              <div className="space-y-4">
                <SkeletonText className="bg-white/10" />
                <SkeletonText className="bg-white/10" />
                <SkeletonText className="w-5/6 bg-white/10" />
                <SkeletonText className="bg-white/10" />
                <SkeletonText className="w-4/5 bg-white/10" />
              </div>
            </>
          ) : !content?.intro ? (
            // No content placeholder
            <div className="text-center py-20">
              <div className="mb-6">
                <svg
                  className="w-20 h-20 mx-auto text-white/20"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>
              <h1 className="font-['Poppins:SemiBold',sans-serif] text-[32px] text-white mb-4">
                {language === 'en' ? 'Privacy Policy' : 'Politica de Confidențialitate'}
              </h1>
              <p className="font-['Inter:Regular',sans-serif] text-[16px] text-white/60 mb-8">
                {language === 'en' 
                  ? 'Content has not been added yet. Please contact the administrator to add privacy policy.'
                  : 'Conținutul nu a fost încă adăugat. Vă rugăm să contactați administratorul pentru a adăuga politica de confidențialitate.'}
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="mb-12">
                <h1 className="font-['Poppins:SemiBold',sans-serif] text-[40px] md:text-[56px] text-white mb-4">
                  {content.title || (language === 'en' ? 'Privacy Policy' : 'Politica de Confidențialitate')}
                </h1>
              </div>

              {/* Content with preserved formatting */}
              <div className="font-['Inter:Regular',sans-serif] text-[16px] md:text-[18px] text-white/80 leading-[1.8] whitespace-pre-wrap">
                {content.intro}
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
      
      {/* Mobile Sticky Configure Button - Always visible */}
      <button
        onClick={() => setShowContactModal(true)}
        className="md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Poppins:Medium',sans-serif] text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>

      {/* Desktop Sticky Configure Button - Always visible */}
      <button
        onClick={() => setShowContactModal(true)}
        className="hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Poppins:Medium',sans-serif] text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>
      
      {/* Contact Modal */}
      <ContactModal 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}