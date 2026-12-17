import { localize } from "../utils/siteLocale";
import { MEDIA,mediaItems } from '../content/media';
import { useState, useEffect } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ContactFormSwitch } from "./ContactFormSwitch";
import { getSection, getCachedSection, getLocalizedContent } from "../utils/cms-data";
import { useLanguage } from "../contexts/LanguageContext";
import { OptimizedImage } from "./OptimizedImage";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { ChevronLeft, ChevronRight, Facebook, Instagram } from "lucide-react";
import { useSiteSettings } from "../contexts/SiteSettingsContext";

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  type: string;
}

interface AboutContent {
  heroTitle?: string;
  heroSubtitle?: string;
  heroDescription?: string;
  heroImageLeft?: MediaItem[];
  heroImageRight?: MediaItem[];
  // Mission & Vision section
  missionTitle?: string;
  missionDescription?: string;
  missionImage?: MediaItem[];
  // Our Story section
  storyTitle?: string;
  storyDescription?: string;
  storyImage?: MediaItem[];
  // How We Work section
  processTitle?: string;
  processStep1Title?: string;
  processStep1Desc?: string;
  processStep2Title?: string;
  processStep2Desc?: string;
  processStep3Title?: string;
  processStep3Desc?: string;
  processStep4Title?: string;
  processStep4Desc?: string;
  processStep5Title?: string;
  processStep5Desc?: string;
  processStep6Title?: string;
  processStep6Desc?: string;
  // Existing
  showroomTitle?: string;
  showroomDescription?: string;
  showroomPhone?: string;
  showroomAddress?: string;
  showroomAddressDetails?: string;
  galleryTitle?: string;
  galleryImages?: MediaItem[];
  factoryTitle?: string;
  factoryDescription?: string;
  factoryLocation?: string;
  factoryMapLink?: string;
  mapLatitude?: string;
  mapLongitude?: string;
}


/** Replaces unverified or conflicting claims (fixed timelines, warranty scope, certificates, foundation types) with approved neutral wording. */
function sanitizeAbout<T extends Record<string, any>>(c: T, lang: string): T {
  const en = lang !== 'ro';
  return {
    ...c,
    heroDescription: en
      ? 'TINYPODS is a Romanian company designing and manufacturing compact modular buildings for work, guest accommodation and modern living. We combine contemporary design with a steel-frame construction system and an insulated envelope.'
      : 'TINYPODS este o companie românească care proiectează și fabrică clădiri modulare compacte pentru lucru, cazare și locuit modern. Combinăm designul contemporan cu un sistem constructiv pe structură metalică și o anvelopă izolată.',
    missionDescription: en
      ? 'Our aim is to make compact modular buildings easier to understand, configure and place: clear specifications, practical design and a transparent process from the first conversation to handover.'
      : 'Scopul nostru este ca clădirile modulare compacte să fie mai ușor de înțeles, configurat și amplasat: specificații clare, design practic și un proces transparent de la prima discuție până la predare.',
    processStep3Desc: en
      ? 'Support and placement depend on the project and the site. Options such as ground screws, anchored posts or concrete bases are assessed according to ground conditions, local requirements and the selected model. Utility connection points are also planned at this stage.'
      : 'Sistemul de susținere și amplasare depinde de proiect și de teren. Opțiuni precum șuruburi de sol, stâlpi ancorați sau fundații din beton sunt evaluate în funcție de condițiile terenului, cerințele locale și modelul ales. Tot în această etapă se planifică punctele de racordare la utilități.',
    processStep5Desc: en
      ? 'Production and delivery timing depends on the selected model, specification, production schedule, destination and site readiness. Your proposal will include the current estimated schedule.'
      : 'Termenele de producție și livrare depind de modelul ales, specificație, programul de producție, destinație și pregătirea amplasamentului. Oferta dumneavoastră va include programul estimat actual.',
    processStep6Desc: en
      ? 'We hand over the building and provide the agreed documentation. Warranty scope and terms are specified in your contract and technical documentation.'
      : 'Predăm clădirea și furnizăm documentația agreată. Domeniul și condițiile garanției sunt precizate în contractul și documentația tehnică.',
  };
}

export function AboutPage() {
  const { language , locale} = useLanguage();
  const { settings } = useSiteSettings();

  // Default fallback content — defined first so we can use it as initial state
  const defaultContent: AboutContent = {
    heroTitle: localize(locale, 'About us', 'Despre noi'),
    heroSubtitle: localize(locale, 'Building the future\nof living', 'Construim viitorul\nlocuinței'),
    heroDescription: language === 'en' 
      ? 'TINYPODS is a Romanian company dedicated to manufacturing high-quality modular homes. We combine innovative design with sustainable materials to create homes that are efficient, beautiful, and built to last.'
      : 'TINYPODS este o companie românească dedicată fabricării de case modulare de înaltă calitate. Combinăm designul inovator cu materiale sustenabile pentru a crea case eficiente, frumoase și construite să dureze.',
    // Mission & Vision defaults
    missionTitle: localize(locale, 'Our Mission & Vision', 'Misiunea și viziunea TINYPODS'),
    missionDescription: language === 'en'
      ? 'Our mission is to empower individuals and families to adopt a simpler, more sustainable lifestyle through our beautifully crafted tiny homes.\n\nWe strive to redefine the concept of home, making it more accessible, more ecological, and adapted to the unique needs of each owner.\n\nAt the heart of everything we do is a commitment to quality, craftsmanship, and innovation.\n\nWe believe that small spaces should never compromise on comfort or style.'
      : 'Misiunea noastră este de a împuternici indivizii și familiile să adopte un stil de viață mai simplu și mai durabil prin casele noastre minuscule frumos lucrate.\n\nNe străduim să redefinim conceptul de casă, făcându-l mai accesibil, mai ecologic și adaptat nevoilor unice ale fiecărui proprietar.\n\nÎn centrul a tot ceea ce facem este angajamentul față de calitate, măiestrie și inovație.\n\nCredem că spațiile mici nu trebuie să facă compromisuri la confort sau stil.',
    missionImage: mediaItems([MEDIA.about.mission]),
    // Our Story defaults
    storyTitle: localize(locale, 'How TINYPODS Was Born', 'Cum s-a născut TINYPODS'),
    storyDescription: language === 'en'
      ? 'We live in a world where the days pass by without us realizing. Morning, coffee, work, traffic, phones, notifications, plans. And, in the end, a long sigh: another day has passed.\n\nBut us, two couples united by friendship and a love for nature, said stop. We promised ourselves that we would not let ourselves be caught up in this endless race, that we would always find time for ourselves, for peace, for freedom.\n\nIn the beginning, it was just a weekend getaway. An escape from the city, a breath of fresh air. Then, slowly, it became a lifestyle.\n\nAnd so TINYPODS was born. Not from a business plan or a spur-of-the-moment idea, but from a real need. We wanted something simple, beautiful, integrated into nature.'
      : 'Trăim într-o lume unde zilele se scurg fără să ne dăm seama. Dimineață, cafea, muncă, trafic, telefoane, notificări, planuri. Și, la final, un oftat lung: iar a trecut o zi.\n\nDar noi, două cupluri legate de prietenie și de dragostea pentru natură, am zis stop. Ne-am promis că nu ne vom lăsa prinși în fuga asta continuă, că o să găsim mereu timp pentru noi, pentru liniște, pentru libertate.\n\nLa început, era doar o escapadă de weekend. O evadare din oraș, o gură de aer curat. Apoi, încet-încet, a devenit un stil de viață.\n\nAșa s-a născut TINYPODS. Nu dintr-un plan de afaceri sau dintr-o idee de moment, ci dintr-o nevoie reală. Ne-am dorit ceva simplu, frumos, integrat în natură.',
    storyImage: mediaItems([MEDIA.about.story]),
    // How We Work defaults
    processTitle: localize(locale, 'How We Work', 'Cum lucrăm'),
    processStep1Title: localize(locale, 'Contact Us', 'Ne contactezi'),
    processStep1Desc: language === 'en'
      ? 'We\'ll design your tiny home just the way you like it. We start by offering plans for architecture and electricity, but please note that this service has a fee. Once this fee is accepted, we\'ll provide images showing the final design of your tiny home. When you\'re happy with the project, construction begins.'
      : 'Îți vom proiecta casa micuță așa cum îți place. Vom începe prin a vă oferi planuri pentru arhitectură și electricitate, dar vă rugăm să rețineți că acest serviciu va suporta o taxă. Odată ce taxa este acceptată, vă vom oferi imagini care prezintă designul final al casei dumneavoastră mici. Când sunteți mulțumit de proiect, construcția va începe.',
    processStep2Title: language === 'en' ? 'Sign the Contract' : 'Semnăm contractul',
    processStep2Desc: language === 'en'
      ? 'After we have finalized all aspects of your project and have reached a consensus on the concept, we will provide the purchase contract for review and signing. Upon signing, you\'ll make an initial payment of 50%, and we will begin production of your home.'
      : 'După ce am finalizat toate aspectele proiectului dvs. și am ajuns la un consens asupra conceptului, vi se va furniza contractul de cumpărare pentru examinare și semnare. La semnare, veți inițializa plata în avans de 50%, iar noi vom începe producția casei dumneavoastră.',
    processStep3Title: language === 'en' ? 'Prepare the Site' : 'Pregătești terenul',
    processStep3Desc: language === 'en'
      ? 'You have the option to choose between concrete slab placement, anchored posts, or concrete slabs (for individual modules) depending on your preferences. Additionally, at this stage, it is important to consider utility connections. We provide both the architectural plan and the electrical and plumbing installation plans.'
      : 'Aveți opțiunea de a alege între placare din beton, stâlpi ancorați sau plăci de beton (pentru module individuale) în funcție de preferințele dumneavoastră. În plus, în această etapă, este important să luați în considerare conexiunile la utilități. Asigurăm atât planul arhitectural cât și planurile instalațiilor electrice și sanitare.',
    processStep4Title: language === 'en' ? 'We Build Your Tiny Home' : 'Construim Tiny House-ul ales',
    processStep4Desc: language === 'en'
      ? 'We start building the tiny house according to your wishes. During this process, you\'ll receive regular updates about your project through photos and videos.'
      : 'Începem să construim tiny house-ul în funcție de dorința ta. În timpul acestui proces, veți primi actualizări regulate despre proiectul dvs. prin fotografii și videoclipuri.',
    processStep5Title: language === 'en' ? 'We Deliver Your Tiny Home' : 'Livrăm Tiny House-ul',
    processStep5Desc: language === 'en'
      ? 'Within a maximum of 3 months (depending on complexity) from the contract signing, we will deliver and install it at your doorstep. At this stage, the remaining payment is required.'
      : 'În maximum 3 luni (în funcție de complexitate) de la semnarea contractului, vom ajunge la ușa dumneavoastră gata să vă livrăm și să vă instalăm proiectul. În această etapă, este necesară plata rămasă.',
    processStep6Title: language === 'en' ? 'Finalize the Order' : 'Finalizăm comanda',
    processStep6Desc: language === 'en'
      ? 'We hand over the house, providing all documentation and quality certificates. Our 5-year warranty guarantees peace of mind as you move in and start living in your new tiny home.'
      : 'Predăm casa, furnizând toată documentația și certificatele de calitate. Garanția noastră de 5 ani vă garantează liniștea sufletească pe măsură ce vă mutați și începeți să locuiți în casa dumneavoastră mică.',
    showroomTitle: localize(locale, 'Visit our showroom', 'Vizitează showroom-ul nostru'),
    showroomDescription: language === 'en'
      ? 'Come and see our models in person. Our showroom is open for visits by appointment.'
      : 'Vino și vezi modelele noastre în persoană. Showroom-ul nostru este deschis vizitelor cu programare.',
    showroomPhone: '+40 752 109 002',
    factoryTitle: localize(locale, 'Our Factory', 'Fabrica noastră'),
    factoryDescription: language === 'en' ? 'TINYPODS Factory' : 'Fabrica TINYPODS',
    factoryLocation: 'Str. Bisericii nr. 5, Movilita, Romania',
    mapLatitude: '44.6316',
    mapLongitude: '26.4769',
    heroImageLeft: mediaItems([MEDIA.about.before]),
    heroImageRight: mediaItems([MEDIA.about.after]),
    galleryImages: mediaItems(MEDIA.about.gallery),
  };

  // Initialize with defaults so the page renders INSTANTLY (no loading skeleton)
  // CMS data will seamlessly upgrade the content in the background
  const cachedSection = getCachedSection("about-page", "About Section");
  const [content, setContent] = useState<AboutContent | null>(
    cachedSection ? sanitizeAbout(getLocalizedContent(cachedSection, language), language) : null
  );
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showContactModal, setShowContactModal] = useState(false);

  useEffect(() => {
    const hit = getCachedSection("about-page", "About Section");
    if (hit) setContent(sanitizeAbout(getLocalizedContent(hit, language), language));
    loadContent();
  }, [language]);

  const loadContent = async () => {
    try {
      // Only load About section - model prices loaded by shared context
      const sectionData = await getSection("about-page", "About Section");
      
      setContent(sanitizeAbout(sectionData ? getLocalizedContent(sectionData, language) : defaultContent, language));
    } catch (err) {
      console.error('Error loading About page:', err);
      setContent((prev) => prev ?? defaultContent);
    }
  };

  const nextSlide = () => {
    if (content?.galleryImages) {
      setCurrentSlide((prev) => 
        prev === content.galleryImages!.length - 1 ? 0 : prev + 1
      );
    }
  };

  const prevSlide = () => {
    if (content?.galleryImages) {
      setCurrentSlide((prev) => 
        prev === 0 ? content.galleryImages!.length - 1 : prev - 1
      );
    }
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  if (!content) {
    return (
      <div className="min-h-screen bg-[#060606]">
        <Header currentPage="about" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060606]">
      <Header currentPage="about" />
      
      {/* Hero Section */}
      <section className="pt-[140px] pb-20 max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
        <div className="mb-12">
          {content.heroTitle && (content.heroSubtitle ? (
            <p className="font-['Inter',sans-serif] font-normal text-[14px] leading-[23.04px] text-[#DC3545] mb-4">
              {content.heroTitle}
            </p>
          ) : (
            <h1 className="font-['Manrope','Inter',sans-serif] font-medium text-[48px] sm:text-[77px] leading-tight text-white max-w-2xl mb-6">
              {content.heroTitle}
            </h1>
          ))}
          {content.heroSubtitle && (
            <h1 className="font-['Manrope','Inter',sans-serif] font-medium text-[48px] sm:text-[77px] leading-tight text-white max-w-2xl mb-6">
              {content.heroSubtitle}
            </h1>
          )}
          {content.heroDescription && (
            <p className="font-['Inter',sans-serif] font-normal text-[16px] sm:text-[18px] leading-relaxed text-[#888888] max-w-2xl">
              {content.heroDescription}
            </p>
          )}
        </div>

        {/* Image Comparison */}
        {(content.heroImageLeft || content.heroImageRight) && (
          <div className="grid md:grid-cols-2 gap-6">
            {content.heroImageLeft && content.heroImageLeft.length > 0 && (
              <div className="relative aspect-[4/3] bg-[#111111] rounded-xl overflow-hidden">
                <OptimizedImage
                  src={content.heroImageLeft[0].url}
                  alt="Before"
                  className="w-full h-full object-cover"
                  priority
                />
              </div>
            )}
            {content.heroImageRight && content.heroImageRight.length > 0 && (
              <div className="relative aspect-[4/3] bg-[#111111] rounded-xl overflow-hidden">
                <OptimizedImage
                  src={content.heroImageRight[0].url}
                  alt="After"
                  className="w-full h-full object-cover"
                  priority
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Gallery Section */}
      {content.galleryImages && content.galleryImages.length > 0 && (
        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
          {content.galleryTitle && (
            <h2 className="font-['Manrope','Inter',sans-serif] font-medium text-[40px] sm:text-[56px] leading-tight text-white mb-8">
              {content.galleryTitle}
            </h2>
          )}
          
          {/* Desktop Masonry Grid */}
          <div className="hidden md:grid grid-cols-1 md:grid-cols-2 gap-3 auto-rows-fr">
            <div className="grid grid-rows-3 gap-3">
              {content.galleryImages[0] && (
                <div className="relative rounded-xl overflow-hidden aspect-[16/9] bg-[#111111]">
                  <OptimizedImage
                    src={content.galleryImages[0].url}
                    alt="Gallery 1"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              {content.galleryImages[1] && (
                <div className="relative rounded-xl overflow-hidden aspect-[16/9] bg-[#111111]">
                  <OptimizedImage
                    src={content.galleryImages[1].url}
                    alt="Gallery 2"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              {content.galleryImages[2] && (
                <div className="relative rounded-xl overflow-hidden aspect-[16/9] bg-[#111111]">
                  <OptimizedImage
                    src={content.galleryImages[2].url}
                    alt="Gallery 3"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-rows-3 gap-3">
              {content.galleryImages[3] && (
                <div className="relative rounded-xl overflow-hidden row-span-2 aspect-[9/16] md:aspect-auto bg-[#111111]">
                  <OptimizedImage
                    src={content.galleryImages[3].url}
                    alt="Gallery 4"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              {content.galleryImages[4] && (
                <div className="relative rounded-xl overflow-hidden aspect-[16/9] bg-[#111111]">
                  <OptimizedImage
                    src={content.galleryImages[4].url}
                    alt="Gallery 5"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Mobile Carousel */}
          <div className="md:hidden relative">
            <div className="overflow-hidden rounded-xl">
              <div 
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {content.galleryImages.map((image, index) => (
                  <div key={image.id} className="min-w-full px-2">
                    <div className="relative rounded-xl overflow-hidden aspect-[4/5] bg-[#111111]">
                      <OptimizedImage
                        src={image.url}
                        alt={`Gallery ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={prevSlide}
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
              aria-label="Next slide"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <div className="flex justify-center gap-2 mt-6">
              {content.galleryImages.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentSlide ? 'bg-[#DC3545]' : 'bg-[#888888]'
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* Mission & Vision Section */}
      {/* ═══════════════════════════════════════════════════════ */}
      {(content.missionTitle || content.missionDescription) && (
        <section className="py-20 bg-[#060606]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
            <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
              {/* Text Side */}
              <div>
                {content.missionTitle && (
                  <h2 className="font-['Manrope','Inter',sans-serif] font-medium text-[36px] sm:text-[48px] leading-tight text-white mb-8">
                    {content.missionTitle}
                  </h2>
                )}
                {content.missionDescription && (
                  <div className="space-y-4">
                    {content.missionDescription.split('\n').filter(Boolean).map((paragraph, i) => (
                      <p key={i} className="font-['Inter',sans-serif] font-normal text-[15px] sm:text-[16px] leading-relaxed text-[#aaaaaa]">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}
                <div className="mt-8">
                  <p className="text-gray-400 text-[14px] font-['Manrope','Inter',sans-serif] font-medium mb-4">
                    {localize(locale, 'Follow us on social media', 'Urmărește-ne pe social media')}
                  </p>
                  <div className="flex gap-4">
                    {(settings.facebookUrl || "https://www.facebook.com/profile.php?id=61579009795373") && (
                    <a
                      href={settings.facebookUrl || "https://www.facebook.com/profile.php?id=61579009795373"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 font-['Manrope','Inter',sans-serif] font-medium text-[14px] px-6 py-3 bg-[#DC3545] text-white rounded-lg hover:bg-[#c82333] transition-colors"
                    >
                      <Facebook className="w-5 h-5" />
                      Facebook
                    </a>
                    )}
                    {(settings.instagramUrl || "https://www.instagram.com/tinypodsoffice") && (
                    <a
                      href={settings.instagramUrl || "https://www.instagram.com/tinypodsoffice"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 font-['Manrope','Inter',sans-serif] font-medium text-[14px] px-6 py-3 bg-white text-black rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <Instagram className="w-5 h-5" />
                      Instagram
                    </a>
                    )}
                  </div>
                </div>
              </div>
              {/* Image Side */}
              <div className="relative aspect-[4/3] md:aspect-[3/4] lg:aspect-[4/3] rounded-xl overflow-hidden bg-[#111111]">
                {content.missionImage && content.missionImage.length > 0 ? (
                  <OptimizedImage
                    src={content.missionImage[0].url}
                    alt={content.missionTitle || 'Mission'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1601312044126-06d550c15beb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjB0aW55JTIwaG91c2UlMjBtb2R1bGFyJTIwd29vZCUyMGV4dGVyaW9yJTIwbmlnaHR8ZW58MXx8fHwxNzcyNDQ4OTM4fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                    alt={content.missionTitle || 'Mission'}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* Our Story Section */}
      {/* ═══════════════════════════════════════════════════════ */}
      {(content.storyTitle || content.storyDescription) && (
        <section className="py-20 bg-[#0a0a0a]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
            <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
              {/* Text Side */}
              <div className="order-2 md:order-1">
                {content.storyTitle && (
                  <h2 className="font-['Manrope','Inter',sans-serif] font-medium text-[36px] sm:text-[48px] leading-tight text-white mb-8">
                    {content.storyTitle}
                  </h2>
                )}
                {content.storyDescription && (
                  <div className="space-y-4">
                    {content.storyDescription.split('\n').filter(Boolean).map((paragraph, i) => (
                      <p key={i} className="font-['Inter',sans-serif] font-normal text-[15px] sm:text-[16px] leading-relaxed text-[#aaaaaa]">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}
              </div>
              {/* Image Side */}
              <div className="relative aspect-[4/3] md:aspect-[3/4] lg:aspect-[4/3] rounded-xl overflow-hidden bg-[#111111] order-1 md:order-2">
                {content.storyImage && content.storyImage.length > 0 ? (
                  <OptimizedImage
                    src={content.storyImage[0].url}
                    alt={content.storyTitle || 'Our Story'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1745894118353-88e64617e064?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2R1bGFyJTIwaG9tZSUyMGNhYmluJTIwbmF0dXJlJTIwZm9yZXN0fGVufDF8fHx8MTc3MjQ0ODk0MHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                    alt={content.storyTitle || 'Our Story'}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* How We Work – Process Steps */}
      {/* ═══════════════════════════════════════════════════════ */}
      {content.processTitle && (
        <section className="py-20 bg-[#060606]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
            <h2 className="font-['Manrope','Inter',sans-serif] font-medium text-[40px] sm:text-[56px] leading-tight text-white text-center mb-16">
              {content.processTitle}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { num: '01', title: content.processStep1Title, desc: content.processStep1Desc },
                { num: '02', title: content.processStep2Title, desc: content.processStep2Desc },
                { num: '03', title: content.processStep3Title, desc: content.processStep3Desc },
                { num: '04', title: content.processStep4Title, desc: content.processStep4Desc },
                { num: '05', title: content.processStep5Title, desc: content.processStep5Desc },
                { num: '06', title: content.processStep6Title, desc: content.processStep6Desc },
              ].filter(step => step.title).map((step) => (
                <div
                  key={step.num}
                  className="group relative border border-[#222222] rounded-2xl p-6 sm:p-8 hover:border-[#DC3545]/40 transition-all duration-300 bg-gradient-to-br from-[#111111] to-[#0a0a0a] hover:from-[#151515] hover:to-[#0d0d0d]"
                >
                  {/* Step Number */}
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#333333] group-hover:border-[#DC3545]/60 transition-colors mb-6 bg-[#060606]">
                    <span className="font-['Manrope','Inter',sans-serif] font-medium text-[13px] text-[#888888] group-hover:text-[#DC3545] transition-colors">
                      {step.num}
                    </span>
                  </div>
                  {/* Divider */}
                  <div className="w-full h-px bg-[#222222] group-hover:bg-[#DC3545]/30 transition-colors mb-6" />
                  {/* Title */}
                  <h3 className="font-['Manrope','Inter',sans-serif] font-medium text-[18px] sm:text-[20px] text-white mb-4">
                    {step.title}
                  </h3>
                  {/* Description */}
                  {step.desc && (
                    <p className="font-['Inter',sans-serif] font-normal text-[13px] sm:text-[14px] leading-relaxed text-[#888888]">
                      {step.desc}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Showroom & Factory Section */}
      {(content.showroomTitle || content.factoryDescription || content.mapLatitude) && (
        <section className="py-20 bg-[#0a0a0a]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-[80px]">
            {content.showroomTitle && (
              <h2 className="font-['Manrope','Inter',sans-serif] font-medium text-[40px] sm:text-[56px] leading-tight text-white mb-6">
                {content.showroomTitle}
              </h2>
            )}
            {content.showroomDescription && (
              <p className="font-['Inter',sans-serif] font-normal text-[16px] sm:text-[18px] leading-relaxed text-[#888888] mb-8">
                {content.showroomDescription}
              </p>
            )}
            
            <div className="mb-8">
              {content.factoryDescription && (
                <p className="font-['Manrope','Inter',sans-serif] font-medium text-[24px] sm:text-[28px] text-white mb-2">
                  {content.factoryDescription}
                </p>
              )}
              {content.factoryLocation && (
                <p className="font-['Inter',sans-serif] font-normal text-[16px] sm:text-[18px] text-[#888888] mb-6">
                  {content.factoryLocation}
                </p>
              )}
            </div>
            
            {content.showroomPhone && (
              <p className="font-['Inter',sans-serif] font-normal text-[16px] sm:text-[18px] text-[#888888] mb-8">
                {language === 'en' 
                  ? 'If you are interested in visiting us, please contact us at: '
                  : 'În caz că sunteți interesați să ne faceți o vizită, vă rugăm să ne contactați la numărul de telefon: '
                }
                <a href={`tel:${content.showroomPhone.replace(/\s/g, '')}`} className="text-[#DC3545] hover:underline font-['Manrope','Inter',sans-serif] font-medium">
                  {content.showroomPhone}
                </a>
              </p>
            )}
            
            {content.mapLatitude && content.mapLongitude && (
              <>
                <div className="flex flex-wrap gap-4 mb-8">
                  <a 
                    href={`https://waze.com/ul?ll=${content.mapLatitude},${content.mapLongitude}&navigate=yes`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-['Manrope','Inter',sans-serif] font-medium px-8 py-4 text-[16px] bg-[#DC3545] text-white rounded-lg hover:bg-[#c82333] transition-colors"
                  >
                    {localize(locale, 'Navigate with Waze', 'Condu cu Waze')}
                  </a>
                  <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${content.mapLatitude},${content.mapLongitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-['Manrope','Inter',sans-serif] font-medium px-8 py-4 text-[16px] bg-white text-black rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    {localize(locale, 'Navigate with Maps', 'Condu cu Maps')}
                  </a>
                </div>
                
                <div className="w-full h-96 rounded-xl overflow-hidden">
                  <iframe
                    src={`https://maps.google.com/maps?q=${content.mapLatitude},${content.mapLongitude}&t=m&z=15&output=embed&iwloc=near`}
                    width="100%"
                    height="100%"
                    style={{ border: 0, filter: 'grayscale(100%) invert(100%) brightness(90%) contrast(110%)', minHeight: '384px' }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="Factory Location Map"
                  />
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <Footer />
      
      {/* Configure Buttons */}
      <button
        onClick={() => setShowContactModal(true)}
        className="md:hidden fixed bottom-6 left-4 right-[88px] z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>

      <button
        onClick={() => setShowContactModal(true)}
        className="hidden md:block fixed bottom-24 right-6 z-50 bg-white hover:bg-gray-50 text-[#060606] font-['Manrope','Inter',sans-serif] font-medium text-[16px] py-4 px-6 rounded-[12px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-[#060606]/10 hover:border-[#060606]/20 transition-all duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-100"
      >
        {localize(locale, 'Configure', 'Configurează')}
      </button>
      
      <ContactFormSwitch 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </div>
  );
}