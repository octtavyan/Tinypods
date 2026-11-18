import { useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactModal } from "./ContactModal";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { Skeleton, SkeletonText, SkeletonHeading } from "./ui/skeleton";

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQContent {
  title?: string;
  subtitle?: string;
  faqs?: FAQItem[];
}

export function FAQPage() {
  const { language } = useLanguage();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [content, setContent] = useState<FAQContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [showContactModal, setShowContactModal] = useState(false);

  // Default fallback FAQ content
  const defaultContent: FAQContent = {
    title: language === 'en' ? 'Frequently Asked Questions' : 'Întrebări frecvente',
    subtitle: language === 'en' 
      ? 'Everything you need to know about TINYPODS modular homes' 
      : 'Tot ce trebuie să știți despre casele modulare TINYPODS',
    faqs: language === 'en' ? [
      { question: 'What is a modular home?', answer: 'A modular home is a prefabricated building that consists of repeated sections called modules. These modules are individually constructed in a factory setting and then delivered to the intended site of use. Using a crane, the modules are set onto the building\'s foundation and joined together to make a single building.' },
      { question: 'How long does it take to build?', answer: 'Our modular homes are built in approximately 8 weeks. The prefabrication process takes about 60 days in our factory, followed by 2 days of transport and 3 days for on-site placement and final connections.' },
      { question: 'Do I need a foundation?', answer: 'No classic foundation is needed. Our models can be placed on ground screws. It\'s faster, cheaper, and reliable. This also means the home can be relocated if needed.' },
      { question: 'What insulation do you use?', answer: 'We use 9cm Polyurethane closed cell foam insulation with a thermal conductivity coefficient of λ~0.021 W/(m.K), which is significantly better than standard stone wool insulation. This provides excellent thermal performance and humidity protection.' },
      { question: 'Can the home be relocated?', answer: 'Yes! One of the great advantages of our modular homes is that they can be relocated. Since they sit on ground screws rather than a permanent foundation, moving is possible if you need to change locations.' },
      { question: 'What is included in the base structure price?', answer: 'The base structure includes: metal chassis and walls, closed cell foam insulation, electrical and plumbing infrastructure, Salamander tri-panel anti-reflective windows, and OSB interior finish.' },
      { question: 'What is included in the turnkey price?', answer: 'The turnkey package includes everything in the base structure plus: fully equipped bathroom, MDF walls, AC/Boiler with wifi, interior/exterior lights and outlets, laminated floors, and optional Velux windows.' },
      { question: 'Where is your factory located?', answer: 'Our factory is located at Str. Bisericii nr. 5, Movilita, Romania. You can visit our showroom by appointment - contact us at +40 752 109 002.' },
      { question: 'Do you deliver internationally?', answer: 'Yes, we can deliver our modular homes internationally. Transport costs will vary depending on the destination. Contact us for a detailed quote including delivery to your location.' },
      { question: 'What warranties do you offer?', answer: 'We provide comprehensive warranties on our modular homes covering structural integrity, insulation performance, and installed equipment. Contact us for detailed warranty information specific to each model.' }
    ] : [
      { question: 'Ce este o casă modulară?', answer: 'O casă modulară este o clădire prefabricată care constă din secțiuni repetate numite module. Aceste module sunt construite individual într-o fabrică și apoi livrate la locul de utilizare. Folosind o macara, modulele sunt așezate pe fundația clădirii și unite pentru a forma o singură construcție.' },
      { question: 'Cât durează construcția?', answer: 'Casele noastre modulare sunt construite în aproximativ 8 săptămâni. Procesul de prefabricare durează aproximativ 60 de zile în fabrica noastră, urmat de 2 zile de transport și 3 zile pentru amplasare și conexiuni finale.' },
      { question: 'Am nevoie de o fundație?', answer: 'Nu este nevoie de o fundație clasică. Modelele noastre pot fi amplasate pe șuruburi de sol. Este mai rapid, mai ieftin și fiabil. Aceasta înseamnă că locuința poate fi relocată dacă este necesar.' },
      { question: 'Ce izolație folosiți?', answer: 'Folosim izolație din spumă poliuretanică cu celule închise de 9cm, cu un coeficient de conductivitate termică de λ~0.021 W/(m.K), semnificativ mai bun decât izolația standard din vată minerală. Aceasta oferă performanțe termice excelente și protecție împotriva umidității.' },
      { question: 'Poate fi relocată casa?', answer: 'Da! Unul dintre marile avantaje ale caselor noastre modulare este că pot fi relocate. Deoarece stau pe șuruburi de sol în loc de o fundație permanentă, mutarea este posibilă dacă trebuie să schimbați locația.' },
      { question: 'Ce este inclus în prețul structurii de bază?', answer: 'Structura de bază include: șasiu metalic și pereți, izolație din spumă cu celule închise, instalații electrice și sanitare, ferestre Salamander tri-panel anti-reflective și finisaj interior OSB.' },
      { question: 'Ce este inclus în prețul la cheie?', answer: 'Pachetul la cheie include tot ce este în structura de bază plus: baie complet echipată, pereți MDF, AC/Boiler cu wifi, lumini interioare/exterioare și prize, pardoseli laminate și ferestre Velux opționale.' },
      { question: 'Unde este fabrica voastră?', answer: 'Fabrica noastră este situată la Str. Bisericii nr. 5, Movilita, România. Puteți vizita showroom-ul nostru cu programare - contactați-ne la +40 752 109 002.' },
      { question: 'Livrați internațional?', answer: 'Da, putem livra casele noastre modulare internațional. Costurile de transport variază în funcție de destinație. Contactați-ne pentru o ofertă detaliată care include livrarea la locația dumneavoastră.' },
      { question: 'Ce garanții oferiți?', answer: 'Oferim garanții complete pentru casele noastre modulare care acoperă integritatea structurală, performanța izolației și echipamentele instalate. Contactați-ne pentru informații detaliate despre garanție specifice fiecărui model.' }
    ]
  };

  useEffect(() => {
    loadContent();
  }, [language]);

  const loadContent = async () => {
    setLoading(true);
    try {
      // Only load FAQ section - model prices loaded by shared context
      const sectionData = await getSection("faq-page", "FAQ Section");
      
      if (sectionData) {
        const localizedContent = getLocalizedContent(sectionData, language);
        setContent(localizedContent);
      } else {
        // Use defaults when no CMS data
        setContent(defaultContent);
      }
    } catch (err) {
      console.error('Error loading FAQ page:', err);
      setContent(defaultContent);
    } finally {
      setLoading(false);
    }
  };

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060606] flex flex-col">
        <Header currentPage="faq" />
        <main className="flex-1 bg-[#060606] pt-[100px] pb-16">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
            <div className="mb-12 md:mb-16">
              <SkeletonHeading className="h-16 w-3/4 max-w-2xl mb-4" />
              <SkeletonText className="w-1/2 max-w-xl" />
            </div>
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="border border-white/10 rounded-lg p-6">
                  <SkeletonText className="w-3/4 mb-2" />
                </div>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!content || !content.faqs || content.faqs.length === 0) {
    return (
      <div className="min-h-screen bg-[#060606] flex flex-col">
        <Header currentPage="faq" />
        <main className="flex-1 bg-[#060606] pt-[100px] pb-16">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px] flex items-center justify-center min-h-[60vh]">
            <p className="text-[#888888] font-['Poppins:Regular',sans-serif]">
              {language === 'en' ? 'Content not available' : 'Conținut indisponibil'}
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060606] flex flex-col">
      <Header currentPage="faq" />
      
      <main className="flex-1 bg-[#060606] pt-[100px] pb-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
          {/* Header */}
          <div className="mb-12 md:mb-16">
            {content.title && (
              <h1 className="font-['Poppins:SemiBold',sans-serif] text-[40px] md:text-[56px] lg:text-[64px] text-white mb-4">
                {content.title}
              </h1>
            )}
            {content.subtitle && (
              <p className="font-['Inter:Regular',sans-serif] text-[18px] md:text-[20px] text-white/80">
                {content.subtitle}
              </p>
            )}
          </div>

          {/* FAQ Items */}
          <div className="space-y-4">
            {content.faqs.map((faq, index) => (
              <div
                key={index}
                className="border border-white/10 rounded-lg overflow-hidden transition-colors hover:border-white/20"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full flex items-center justify-between p-6 text-left"
                >
                  <h3 className="font-['Poppins:Medium',sans-serif] text-[18px] md:text-[20px] text-white pr-4">
                    {faq.question}
                  </h3>
                  <ChevronDown
                    className={`w-6 h-6 text-white/60 flex-shrink-0 transition-transform duration-300 ${
                      openIndex === index ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    openIndex === index ? 'max-h-[1000px]' : 'max-h-0'
                  }`}
                >
                  <div className="px-6 pb-6">
                    <p className="font-['Inter:Regular',sans-serif] text-[16px] md:text-[18px] text-white/70 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
      
      {/* Configure Buttons */}
      <button
        onClick={() => setShowContactModal(true)}
        className="md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Poppins:Medium',sans-serif] text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>

      <button
        onClick={() => setShowContactModal(true)}
        className="hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Poppins:Medium',sans-serif] text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {language === 'ro' ? 'Configurează' : 'Configure'}
      </button>
      
      <ContactModal 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}