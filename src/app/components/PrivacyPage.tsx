import { localize } from "../utils/siteLocale";
import { useState, useEffect } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactModal } from "./ContactModal";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";

interface PrivacyContent {
  title?: string;
  intro?: string; // This is the correct field name from CMS
}

export function PrivacyPage() {
  const { language , locale} = useLanguage();
  const [showContactModal, setShowContactModal] = useState(false);

  // Default fallback content
  const defaultContent: PrivacyContent = {
    title: localize(locale, 'Privacy Policy', 'Politica de Confidențialitate'),
    intro: locale !== 'ro'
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
- Contact information (name, email, phone and project details) when you submit an enquiry. It is sent through Cloudflare Email Service to our business inbox; this site does not store a lead database.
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

Optional Meta and ChatGPT advertising measurement is enabled only with your permission. WhatsApp opens an external service subject to its own privacy terms. You can withdraw measurement consent through Cookie settings. No contact fields are passed to advertising pixels.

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
- Informații de contact (nume, email, telefon și detalii despre proiect) transmise prin Cloudflare Email Service către căsuța noastră de email; site-ul nu păstrează o bază de date de lead-uri.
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

Măsurarea opțională pentru publicitatea Meta și ChatGPT este activată numai cu permisiunea dumneavoastră. WhatsApp deschide un serviciu extern cu condiții proprii de confidențialitate. Consimțământul pentru măsurare poate fi retras din Preferințe cookie. Datele de contact nu sunt transmise pixelilor publicitari.

10. MODIFICĂRI ALE ACESTEI POLITICI

Putem actualiza această Politică de Confidențialitate din când în când. Orice modificări vor fi postate pe această pagină cu o dată de revizuire actualizată.

11. CONTACT

Pentru orice întrebări despre această Politică de Confidențialitate, vă rugăm să ne contactați la hello@tinypods.ro.`
  };

  if (locale !== "en" && locale !== "ro" && defaultContent.intro) {
    defaultContent.intro = defaultContent.intro.split("\n").map(line=>localize(locale,line)).join("\n");
  }
  // Initialize with defaults — renders INSTANTLY, CMS data upgrades in background
  const [content, setContent] = useState<PrivacyContent>(defaultContent);

  useEffect(() => {
    setContent(defaultContent);
    const loadContent = async () => {
      try {
        const sectionData = await getSection("privacy-page", "Privacy Section");
        
        if (!sectionData) setContent(defaultContent);
        if (sectionData) {
          const localizedContent = getLocalizedContent(sectionData, language);
          setContent(localizedContent as PrivacyContent);
        }
        else setContent(defaultContent);
      } catch (err) {
        // Defaults are already showing
      }
    };
    
    loadContent();
  }, [language, locale]);

  return (
    <div className="min-h-screen bg-[#060606] flex flex-col">
      <Header currentPage="privacy" />
      
      <main className="flex-1 bg-[#060606] pt-[100px] pb-16">
        <div className="max-w-[900px] mx-auto px-4 sm:px-6 md:px-8">
          {/* Header */}
          <div className="mb-12">
            <h1 className="font-['Manrope','Inter',sans-serif] font-semibold text-[40px] md:text-[56px] text-white mb-4">
              {content.title || (localize(locale, 'Privacy Policy', 'Politica de Confidențialitate'))}
            </h1>
          </div>

          {/* Content with preserved formatting */}
          <div className="font-['Inter',sans-serif] font-normal text-[16px] md:text-[18px] text-white/80 leading-[1.8] whitespace-pre-wrap">
            {content.intro}
          </div>
        </div>
      </main>

      <Footer />
      
      {/* Mobile Sticky Configure Button - Always visible */}
      <button
        onClick={() => setShowContactModal(true)}
        className="md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>

      {/* Desktop Sticky Configure Button - Always visible */}
      <button
        onClick={() => setShowContactModal(true)}
        className="hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>
      
      {/* Contact Modal */}
      <ContactModal 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}
