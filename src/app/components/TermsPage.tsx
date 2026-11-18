import { useState, useEffect } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactModal } from "./ContactModal";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { Skeleton, SkeletonText, SkeletonHeading } from "./ui/skeleton";

interface TermsContent {
  title?: string;
  intro?: string; // This is the correct field name from CMS
}

export function TermsPage() {
  const { language } = useLanguage();
  const [content, setContent] = useState<TermsContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [showContactModal, setShowContactModal] = useState(false);

  // Default fallback content
  const defaultContent: TermsContent = {
    title: language === 'en' ? 'Terms & Conditions' : 'Termeni și Condiții',
    intro: language === 'en' 
      ? `Terms and Conditions of Use

Last updated: January 2025

1. GENERAL PROVISIONS

These Terms and Conditions govern the use of the TINYPODS website and the purchase of modular homes manufactured by TINYPODS S.R.L.

By accessing this website, you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, please do not use our website.

2. COMPANY INFORMATION

Company: TINYPODS S.R.L
VAT: 50508421
EUID: ROONRC.J2024019956002
Address: Str. Bisericii nr. 5, Movilita, Romania
Email: hello@tinypods.ro
Phone: +40 752 109 002

3. PRODUCTS AND SERVICES

TINYPODS manufactures and sells modular homes. All prices displayed on the website include VAT unless otherwise stated. Product specifications, images, and descriptions are provided for informational purposes and may be subject to minor variations.

4. ORDERING AND PAYMENT

Orders can be placed through our website contact form or by contacting us directly. A deposit is required to confirm your order. Payment terms and delivery schedules will be agreed upon in the sales contract.

5. DELIVERY

Delivery times are estimates and may vary depending on production schedules and logistics. Standard delivery includes transport to your location and placement on prepared ground screws or foundation.

6. WARRANTY

All TINYPODS modular homes come with a structural warranty. Specific warranty terms will be detailed in your purchase contract.

7. LIMITATION OF LIABILITY

TINYPODS shall not be liable for any indirect, incidental, or consequential damages arising from the use of our products or services.

8. GOVERNING LAW

These Terms and Conditions are governed by Romanian law. Any disputes shall be resolved in the competent courts of Romania.

9. CONTACT

For any questions regarding these Terms and Conditions, please contact us at hello@tinypods.ro.`
      : `Termeni și Condiții de Utilizare

Ultima actualizare: Ianuarie 2025

1. DISPOZIȚII GENERALE

Acești Termeni și Condiții reglementează utilizarea site-ului TINYPODS și achiziționarea de case modulare fabricate de TINYPODS S.R.L.

Prin accesarea acestui site, sunteți de acord să fiți obligat de acești Termeni și Condiții. Dacă nu sunteți de acord cu vreo parte a acestor termeni, vă rugăm să nu utilizați site-ul nostru.

2. INFORMAȚII DESPRE COMPANIE

Compania: TINYPODS S.R.L
CUI: 50508421
EUID: ROONRC.J2024019956002
Adresa: Str. Bisericii nr. 5, Movilita, România
Email: hello@tinypods.ro
Telefon: +40 752 109 002

3. PRODUSE ȘI SERVICII

TINYPODS fabrică și vinde case modulare. Toate prețurile afișate pe site includ TVA, cu excepția cazului în care se specifică altfel. Specificațiile produselor, imaginile și descrierile sunt furnizate în scop informativ și pot fi supuse unor variații minore.

4. COMENZI ȘI PLĂȚI

Comenzile pot fi plasate prin formularul de contact de pe site sau contactându-ne direct. Este necesară o plată în avans pentru confirmarea comenzii. Termenii de plată și programul de livrare vor fi conveniți în contractul de vânzare.

5. LIVRARE

Timpii de livrare sunt estimări și pot varia în funcție de programul de producție și logistică. Livrarea standard include transportul la locația dvs. și amplasarea pe șuruburi de sol sau fundație pregătită.

6. GARANȚIE

Toate casele modulare TINYPODS vin cu o garanție structurală. Termenii specifici de garanție vor fi detaliați în contractul de achiziție.

7. LIMITAREA RĂSPUNDERII

TINYPODS nu va fi răspunzător pentru niciun daune indirecte, accidentale sau consecvente care decurg din utilizarea produselor sau serviciilor noastre.

8. LEGEA APLICABILĂ

Acești Termeni și Condiții sunt guvernați de legislația română. Orice dispute vor fi soluționate în instanțele competente din România.

9. CONTACT

Pentru orice întrebări privind acești Termeni și Condiții, vă rugăm să ne contactați la hello@tinypods.ro.`
  };

  useEffect(() => {
    const loadContent = async () => {
      try {
        // Only load Terms section - model prices loaded by shared context
        const sectionData = await getSection("terms-page", "Terms Section");
        
        if (sectionData) {
          const localizedContent = getLocalizedContent(sectionData, language);
          setContent(localizedContent as TermsContent);
        } else {
          // Use defaults when no CMS data
          setContent(defaultContent);
        }
      } catch (err) {
        console.error("Error loading terms:", err);
        setContent(defaultContent);
      } finally {
        setLoading(false);
      }
    };
    
    loadContent();
  }, [language]);

  return (
    <div className="min-h-screen bg-[#060606] flex flex-col">
      <Header currentPage="terms" />
      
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
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h1 className="font-['Poppins:SemiBold',sans-serif] text-[32px] text-white mb-4">
                {language === 'en' ? 'Terms & Conditions' : 'Termeni și Condiții'}
              </h1>
              <p className="font-['Inter:Regular',sans-serif] text-[16px] text-white/60 mb-8">
                {language === 'en' 
                  ? 'Content has not been added yet. Please contact the administrator to add terms and conditions.'
                  : 'Conținutul nu a fost încă adăugat. Vă rugăm să contactați administratorul pentru a adăuga termeni și condiții.'}
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="mb-12">
                <h1 className="font-['Poppins:SemiBold',sans-serif] text-[40px] md:text-[56px] text-white mb-4">
                  {content.title || (language === 'en' ? 'Terms & Conditions' : 'Termeni și Condiții')}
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