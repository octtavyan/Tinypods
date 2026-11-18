const U = (p: string) => `https://res.cloudinary.com/driv1havv/image/upload/${p}.webp`;

const img = (id: string, p: string) => [{ id, url: U(p), filename: `${id}.webp`, type: "image" }];

export const ABOUT_SUGGESTED_MEDIA: Record<string, any[]> = {
  heroImageLeft: img("about-hero-left", "v1781777297/dx3tzsa67vcoy6oalxbl"),
  heroImageRight: img("about-hero-right", "v1781777319/zznxxcgip71iaxceh546"),
  missionImage: img("about-mission", "v1781777304/x2mmwijooslgo6xhake6"),
  storyImage: img("about-story", "v1781777313/h3oi7ytfuq1na1uudukl"),
  galleryImages: [
    ["g1", "v1781777282/bg2bqoft9hfuwq0xbjdw"],
    ["g2", "v1781777311/weeghwz8pf7mxqm5hg8w"],
    ["g3", "v1781777305/qrupjsoezvqrecty4em0"],
    ["g4", "v1781777285/yhftmewwoqhkngl6zpyx"],
    ["g5", "v1781777286/cmgcgkxnyzhexfiqpee6"],
    ["g6", "v1781777327/bpeowx0izislpiihv3c6"],
    ["g7", "v1781777335/jf6m8nzkidme1xaejb2e"],
    ["g8", "v1781777293/oyyoosqxxnuprlfbkadm"],
  ].map(([id, p]) => ({ id: `about-${id}`, url: U(p), filename: `about-${id}.webp`, type: "image" })),
};

export const ABOUT_SUGGESTED_EN: Record<string, string> = {
  heroTitle: "About us",
  heroSubtitle: "Building the future\nof living",
  heroDescription:
    "TINYPODS is a Romanian company that designs and manufactures modular homes. We pair considered design with durable, sustainable materials to make homes that are efficient, beautiful and built to last.",
  galleryTitle: "Life inside a TINYPODS",
  missionTitle: "Our Mission & Vision",
  missionDescription:
    "Our mission is to help people live simpler, lighter and closer to nature, without giving up comfort or design.\n\nWe want to rethink what a home can be: more accessible, more ecological and shaped around how you actually live.\n\nOur vision is a Romania where a well-built, energy-efficient home is within reach of every family, delivered in months instead of years.",
  storyTitle: "How TINYPODS Was Born",
  storyDescription:
    "Days pass quickly: morning, coffee, work, traffic, notifications. And at the end, a long sigh: another day gone.\n\nWe are two couples bound by friendship and a love of nature, and we decided to slow down. We started sketching a small home that could sit anywhere, from a forest edge to a mountain view.\n\nThat sketch became our first model. Today every TINYPODS is built in our own workshop, with the same care as if we were building it for ourselves.",
  processTitle: "How We Work",
  processStep1Title: "Contact Us",
  processStep1Desc:
    "Tell us about your plans. We design the home around you, starting with architecture and electrical plans (a fee applies), then share images of the final design.",
  processStep2Title: "Sign the Contract",
  processStep2Desc:
    "Once the concept is agreed, we send the purchase contract. On signing you make a 50% advance payment and we start production.",
  processStep3Title: "Prepare the Site",
  processStep3Desc:
    "Choose a concrete slab, anchored posts or individual concrete pads, depending on your land. We can also advise on and provide utility connections.",
  processStep4Title: "We Build Your Tiny Home",
  processStep4Desc:
    "Production starts to your specification. Throughout the build you receive regular photo and video updates.",
  processStep5Title: "We Deliver Your Tiny Home",
  processStep5Desc:
    "Within a maximum of 3 months from signing (depending on complexity) we deliver and install it at your site. The remaining payment is due at this stage.",
  processStep6Title: "Finalize the Order",
  processStep6Desc:
    "We hand over the keys together with all documentation and quality certificates. A 5-year warranty lets you move in with peace of mind.",
};

export const ABOUT_SUGGESTED_RO: Record<string, string> = {
  heroTitle: "Despre noi",
  heroSubtitle: "Construim viitorul\nlocuinței",
  heroDescription:
    "TINYPODS este o companie românească ce proiectează și fabrică case modulare. Îmbinăm designul atent cu materiale durabile și sustenabile pentru a crea locuințe eficiente, frumoase și făcute să dureze.",
  galleryTitle: "Viața într-un TINYPODS",
  missionTitle: "Misiunea și viziunea TINYPODS",
  missionDescription:
    "Misiunea noastră este să ajutăm oamenii să trăiască mai simplu, mai ușor și mai aproape de natură, fără să renunțe la confort sau la design.\n\nVrem să regândim ce poate fi o casă: mai accesibilă, mai ecologică și croită după felul în care trăiești de fapt.\n\nViziunea noastră este o Românie în care o locuință bine construită și eficientă energetic este la îndemâna fiecărei familii, livrată în luni, nu în ani.",
  storyTitle: "Cum s-a născut TINYPODS",
  storyDescription:
    "Zilele trec repede: dimineață, cafea, muncă, trafic, notificări. Iar la final, un oftat lung: iar a trecut o zi.\n\nNoi suntem două cupluri legate de prietenie și de dragostea pentru natură și am hotărât să încetinim. Am început să schițăm o casă mică, care să încapă oriunde, de la marginea unei păduri până într-o priveliște de munte.\n\nSchița aceea a devenit primul nostru model. Astăzi fiecare TINYPODS este construit în atelierul nostru, cu aceeași grijă ca și cum l-am construi pentru noi.",
  processTitle: "Cum lucrăm",
  processStep1Title: "Ne contactezi",
  processStep1Desc:
    "Spune-ne ce ai în minte. Proiectăm casa în jurul tău, începând cu planurile de arhitectură și electrice (serviciu cu taxă), apoi îți arătăm imagini cu designul final.",
  processStep2Title: "Semnăm contractul",
  processStep2Desc:
    "După ce conceptul este stabilit, îți trimitem contractul de vânzare-cumpărare. La semnare achiți un avans de 50%, iar noi începem producția.",
  processStep3Title: "Pregătești terenul",
  processStep3Desc:
    "Alegi între placă de beton, stâlpi ancorați sau fundații individuale din beton, în funcție de teren. Te sfătuim și, la nevoie, asigurăm și racordurile la utilități.",
  processStep4Title: "Construim Tiny House-ul ales",
  processStep4Desc:
    "Începem producția conform dorințelor tale. Pe tot parcursul construcției primești actualizări regulate prin fotografii și videoclipuri.",
  processStep5Title: "Livrăm Tiny House-ul",
  processStep5Desc:
    "În maximum 3 luni de la semnare (în funcție de complexitate) livrăm și instalăm casa la locația ta. În această etapă se achită restul sumei.",
  processStep6Title: "Finalizăm comanda",
  processStep6Desc:
    "Predăm cheile împreună cu toată documentația și certificatele de calitate. Garanția de 5 ani te lasă să te muți cu liniștea sufletească.",
};
