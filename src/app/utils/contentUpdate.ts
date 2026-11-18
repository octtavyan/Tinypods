/**
 * One-shot, additive public-content update (dimensions, evidence-based claims,
 * FAQ, SEO defaults). Runs in the admin with the logged-in session.
 *
 * Safety: backs up every key it touches to `backup:content-update:<timestamp>`
 * first; only edits text fields; never touches IDs, slugs, prices, images or leads.
 * Idempotent: running it twice produces the same result.
 */
import { kvGet, kvSet } from "./supabase-direct";
import { forceClearCMSCache } from "./cms-data";

type Json = any;
const VARIANTS = ["content", "content_en", "content_ro"] as const;

const SIZE = {
  blackstar: { en: "24 m² external footprint", ro: "24 m² amprentă exterioară", dim: "3.2 × 7.5 m", dimRo: "3,2 × 7,5 m" },
  bunky: { en: "19.2 m² external footprint", ro: "19,2 m² amprentă exterioară", dim: "3.2 × 6 m", dimRo: "3,2 × 6 m" },
  nova: { en: "32 m² external footprint", ro: "32 m² amprentă exterioară", dim: "3.2 × 10 m", dimRo: "3,2 × 10 m" },
};

const CARD = {
  blackstar: {
    en: "A compact TinyPod with a dedicated sleeping loft.",
    ro: "Un TinyPod compact, cu mansardă dedicată pentru dormit.",
  },
  bunky: {
    en: "Compact single-level TinyPod for work, guests and short stays.",
    ro: "TinyPod compact, pe un singur nivel, pentru lucru, oaspeți și sejururi scurte.",
  },
  nova: {
    en: "A complete single-level layout designed for longer stays.",
    ro: "O casă completă pe un singur nivel, gândită pentru sejururi mai lungi.",
  },
};

const INTRO = {
  blackstar: {
    en: "Black Star combines a 3.2 × 7.5 metre external footprint with a full-height living area and a dedicated sleeping loft. A kitchen, bathroom and generous glazing make it suitable for weekend retreats, premium rentals, guest accommodation and compact living. Closed-cell sprayed polyurethane foam insulation (supplier reference λ ≈ 0.021 W/(m·K)) and Salamander greenEvolution 76 MD Premium windows complete the envelope.",
    ro: "Black Star combină o amprentă exterioară de 3,2 × 7,5 metri cu o zonă de zi la înălțime completă și o mansardă dedicată pentru dormit. Bucătăria, baia și geamurile generoase îl fac potrivit pentru escapade de weekend, închirieri premium, cazare pentru oaspeți și locuit compact. Izolația din spumă poliuretanică pulverizată cu celule închise (λ de referință ≈ 0,021 W/(m·K)) și ferestrele Salamander greenEvolution 76 MD Premium completează anvelopa.",
  },
  bunky: {
    en: "Bunkie is the most compact TinyPods model, designed around a simple single-level layout. Its 3.2 × 6 metre external footprint combines a bright main space with a compact kitchen and bathroom, making it suitable for a garden office, guest accommodation, holiday retreat or independently operated rental unit. Closed-cell sprayed polyurethane foam insulation (supplier reference λ ≈ 0.021 W/(m·K)) and Salamander greenEvolution 76 MD Premium windows complete the envelope.",
    ro: "Bunkie este cel mai compact model TinyPods, construit în jurul unui plan simplu, pe un singur nivel. Amprenta sa exterioară de 3,2 × 6 metri îmbină un spațiu principal luminos cu o bucătărie și o baie compacte, potrivit pentru birou de grădină, cazare pentru oaspeți, refugiu de vacanță sau unitate de închiriere. Izolația din spumă poliuretanică pulverizată cu celule închise (λ de referință ≈ 0,021 W/(m·K)) și ferestrele Salamander greenEvolution 76 MD Premium completează anvelopa.",
  },
  nova: {
    en: "Nova is the most residential TinyPods configuration. Across a 3.2 × 10 metre external footprint, the single-level layout provides a dedicated sleeping area, storage, bathroom, kitchen, dining and living space, suited to longer stays, premium holiday accommodation and compact residential use. Closed-cell sprayed polyurethane foam insulation (supplier reference λ ≈ 0.021 W/(m·K)) and Salamander greenEvolution 76 MD Premium windows complete the envelope.",
    ro: "Nova este cea mai rezidențială configurație TinyPods. Pe o amprentă exterioară de 3,2 × 10 metri, planul pe un singur nivel oferă o zonă dedicată pentru dormit, depozitare, baie, bucătărie, zonă de luat masa și living, potrivit pentru sejururi lungi, cazare premium de vacanță și locuit compact. Izolația din spumă poliuretanică pulverizată cu celule închise (λ de referință ≈ 0,021 W/(m·K)) și ferestrele Salamander greenEvolution 76 MD Premium completează anvelopa.",
  },
};

const LEVEL = {
  blackstar: { en: "main level + loft", ro: "parter + mansardă" },
  bunky: { en: "single level", ro: "un singur nivel" },
  nova: { en: "single level", ro: "un singur nivel" },
};

const FAQ_EN = [
  ["How big is a TinyPod?", "TinyPods models are 3.2 metres wide. Current external lengths range from 6 metres for Bunkie to 10 metres for Nova. Areas quoted are rectangular external footprints, not net usable area."],
  ["How big is Bunkie?", "Bunkie has external dimensions of 3.2 × 6 metres, giving it a rectangular external footprint of 19.2 m²."],
  ["How big is Black Star?", "Black Star measures 3.2 × 7.5 metres externally, giving it a rectangular external footprint of 24 m². It also features a dedicated sleeping loft."],
  ["How big is Nova?", "Nova measures 3.2 × 10 metres externally, giving it a rectangular external footprint of 32 m²."],
  ["What windows does TinyPods use?", "The referenced TinyPods glazing package uses Salamander greenEvolution 76 MD Premium PVC profiles, insulated glazing and Roto NX hardware. Quoted complete-window Uw values vary by element, approximately 0.93–1.19 W/(m²K)."],
  ["Which model is best for a garden office or Airbnb?", "Bunkie suits a garden office, guest pod or compact Airbnb. Black Star, with its sleeping loft, suits holiday and rental use. Nova suits longer stays, couples and small families."],
];
const FAQ_RO = [
  ["Cât de mare este un TinyPod?", "Modelele TinyPods au o lățime de 3,2 metri. Lungimile exterioare actuale variază de la 6 metri la Bunkie la 10 metri la Nova. Suprafețele indicate sunt amprente exterioare dreptunghiulare, nu suprafață utilă netă."],
  ["Cât de mare este Bunkie?", "Bunkie are dimensiunile exterioare de 3,2 × 6 metri, adică o amprentă exterioară dreptunghiulară de 19,2 m²."],
  ["Cât de mare este Black Star?", "Black Star măsoară 3,2 × 7,5 metri la exterior, adică o amprentă exterioară dreptunghiulară de 24 m², și are o mansardă dedicată pentru dormit."],
  ["Cât de mare este Nova?", "Nova măsoară 3,2 × 10 metri la exterior, adică o amprentă exterioară dreptunghiulară de 32 m²."],
  ["Ce ferestre folosește TinyPods?", "Pachetul de geamuri de referință folosește profile PVC Salamander greenEvolution 76 MD Premium, geam termoizolant și feronerie Roto NX. Valorile Uw ale ferestrei complete, din ofertă, variază în funcție de element, aproximativ 0,93–1,19 W/(m²K)."],
  ["Ce model este potrivit pentru birou de grădină sau Airbnb?", "Bunkie se potrivește ca birou de grădină, cameră pentru oaspeți sau Airbnb compact. Black Star, cu mansarda pentru dormit, e potrivit pentru vacanțe și închirieri. Nova se potrivește sejururilor lungi, cuplurilor și familiilor mici."],
];
const INSUL_EN = "We use closed-cell sprayed polyurethane foam. The current supplier reference lists thermal conductivity of approximately λ 0.021 W/(m·K); a lower value means less heat passes through the material. Final installed thickness depends on the model specification.";
const INSUL_RO = "Folosim spumă poliuretanică pulverizată cu celule închise. Referința actuală a furnizorului indică o conductivitate termică de aproximativ λ 0,021 W/(m·K); o valoare mai mică înseamnă că trece mai puțină căldură prin material. Grosimea finală montată depinde de specificația modelului.";

const LANDING = {
  "section:landing-page:radical-efficiency-section": {
    en: {
      heading: "Designed for\nefficient living",
      description: "A compact building envelope helps reduce the space that needs to be heated and cooled. TinyPods combines continuous insulation, high-performance glazing and efficient heating, cooling and ventilation to create comfortable compact spaces for year-round use.",
      feature1: { title: "Continuous insulation", description: "Closed-cell sprayed polyurethane foam follows the shape of the structure, limiting gaps in the insulation layer." },
      feature2: { title: "High-performance windows", description: "Insulated Salamander window systems combine multi-chamber profiles, multiple seals and insulated glazing." },
      feature3: { title: "Compact by design", description: "Smaller internal volumes can require less energy to condition than much larger buildings; actual consumption depends on climate, orientation, occupancy and equipment." },
    },
    ro: {
      heading: "Gândit pentru\nviață eficientă",
      description: "O anvelopă compactă reduce spațiul care trebuie încălzit și răcit. TinyPods combină izolația continuă, geamurile performante și sisteme eficiente de încălzire, răcire și ventilare pentru spații compacte, confortabile tot timpul anului.",
      feature1: { title: "Izolație continuă", description: "Spuma poliuretanică pulverizată cu celule închise urmărește forma structurii și limitează golurile din stratul de izolație." },
      feature2: { title: "Ferestre performante", description: "Sistemele Salamander izolate combină profile cu mai multe camere, garnituri multiple și geam termoizolant." },
      feature3: { title: "Compact prin design", description: "Volumele interioare mai mici pot necesita mai puțină energie pentru condiționare decât clădirile mult mai mari; consumul real depinde de climă, orientare, ocupare și echipamente." },
    },
  },
  "section:landing-page:metal-structure-section": {
    en: {
      description: "Every TinyPod starts with an independent steel base chassis and a lightweight metal structure designed for off-site production and transportation.",
      feature1: { title: "Steel structure", description: "Independent chassis designed for off-site production and transport." },
      feature2: { title: "Protected envelope", description: "Sheathing, membranes and durable facade finishes protect against weather." },
      feature3: { title: "High-performance openings", description: "Insulated windows and doors provide daylight while limiting heat transfer and air leakage." },
    },
    ro: {
      description: "Fiecare TinyPod pornește de la un șasiu metalic independent și o structură ușoară din metal, gândite pentru producție în afara șantierului și transport.",
      feature1: { title: "Structură din oțel", description: "Șasiu independent, gândit pentru producție în fabrică și transport." },
      feature2: { title: "Anvelopă protejată", description: "Placaje, membrane și finisaje durabile de fațadă protejează împotriva intemperiilor." },
      feature3: { title: "Goluri performante", description: "Ferestrele și ușile izolate aduc lumină naturală și limitează pierderile de căldură și infiltrațiile de aer." },
    },
  },
  "section:landing-page:air-quality-section": {
    en: {
      feature1: { title: "Controlled ventilation", description: "Ventilation helps keep indoor air fresh." },
      feature2: { title: "Daylight", description: "Large glazed openings connect the interior with its surroundings." },
      feature3: { title: "Comfort", description: "Insulation and fresh air support restful, comfortable stays." },
    },
    ro: {
      feature1: { title: "Ventilare controlată", description: "Ventilarea ajută la menținerea unui aer interior proaspăt." },
      feature2: { title: "Lumină naturală", description: "Geamurile mari leagă interiorul de împrejurimi." },
      feature3: { title: "Confort", description: "Izolația și aerul proaspăt susțin sejururi liniștite și confortabile." },
    },
  },
  "section:landing-page:clean-modern-perfect-section": {
    en: { description: "We spend most of our time indoors. You deserve a healthy environment, and a well-designed interior with controlled ventilation helps create a comfortable space. Discover why it matters." },
    ro: { description: "Ne petrecem cea mai mare parte a timpului în interior. Meriți un mediu sănătos, iar un interior bine gândit, cu ventilare controlată, ajută la un spațiu confortabil. Descoperă de ce contează." },
  },
  "section:landing-page:move-in-8-weeks-section": {
    en: {
      heading: "From configuration\nto placement",
      description: "Your TinyPod is prefabricated off site under controlled workshop conditions, then transported and positioned on your prepared site.",
      step1Title: "Configure & site check", step1Description: "Select your model and finishes, then confirm access, positioning, foundation and utilities.",
      step2Title: "Production", step2Description: "Prefabricated off site under controlled workshop conditions.",
      step3Title: "Delivery & placement", step3Description: "Transported to the prepared location, positioned and connected.",
    },
    ro: {
      heading: "De la configurare\nla amplasare",
      description: "TinyPod-ul tău este prefabricat în afara șantierului, în condiții controlate de atelier, apoi transportat și amplasat pe terenul pregătit.",
      step1Title: "Configurare și verificare teren", step1Description: "Alegi modelul și finisajele, apoi confirmăm accesul, poziționarea, fundația și utilitățile.",
      step2Title: "Producție", step2Description: "Prefabricat în afara șantierului, în condiții controlate de atelier.",
      step3Title: "Livrare și amplasare", step3Description: "Transportat la locația pregătită, amplasat și conectat.",
    },
  },
} as Record<string, { en: any; ro: any }>;

function deepMerge(base: Json, patch: Json): Json {
  const out = { ...(base || {}) };
  for (const [k, v] of Object.entries(patch)) {
    out[k] = v && typeof v === "object" && !Array.isArray(v) ? deepMerge(out[k], v) : v;
  }
  return out;
}

function patchVariants(section: Json, fn: (c: Json, lang: "en" | "ro") => Json) {
  for (const v of VARIANTS) {
    if (!section[v]) continue;
    section[v] = fn(section[v], v === "content_ro" ? "ro" : "en");
  }
}

function modelKey(id: string): "blackstar" | "bunky" | "nova" | null {
  if (id.startsWith("black-star")) return "blackstar";
  if (id.startsWith("bunky")) return "bunky";
  if (id.startsWith("nova")) return "nova";
  return null;
}

export interface ContentUpdateResult { ok: boolean; changed: string[]; backupKey?: string; error?: string }

export async function applyContentUpdate(): Promise<ContentUpdateResult> {
  const changed: string[] = [];
  const backup: Record<string, Json> = {};
  const writes: [string, Json][] = [];

  const load = async (key: string) => {
    const v = await kvGet(key);
    if (v == null) return null;
    backup[key] = JSON.parse(JSON.stringify(v));
    return JSON.parse(JSON.stringify(v));
  };

  // 1. Models registry
  const reg = await load("models:registry");
  if (reg?.models) {
    for (const m of reg.models) {
      const k = modelKey(m.id);
      if (!k) continue;
      m.size = SIZE[k].en;
      m.dimensions = SIZE[k].dim;
      m.descriptionEn = CARD[k].en;
      m.descriptionRo = CARD[k].ro;
      if (k === "blackstar") { m.nameEn = "Black Star"; m.nameRo = "Black Star"; }
      if (k === "bunky") { m.nameEn = "Bunkie"; m.nameRo = "Bunkie"; }
    }
    writes.push(["models:registry", reg]);
  }

  // 2. Landing models cards (legacy section, kept in sync)
  const cards = await load("section:landing-page:models-section");
  if (cards) {
    patchVariants(cards, (c, lang) => {
      const set = (slot: string, k: "blackstar" | "bunky") => {
        if (!c[slot]) return;
        c[slot].size = lang === "ro" ? SIZE[k].ro : SIZE[k].en;
        c[slot].dimensions = lang === "ro" ? SIZE[k].dimRo : SIZE[k].dim;
        c[slot].description = CARD[k][lang];
      };
      set("model1", "blackstar");
      set("model2", "bunky");
      if (c.model1) c.model1.name = "Black Star";
      if (c.model2) c.model2.name = "Bunkie";
      return c;
    });
    writes.push(["section:landing-page:models-section", cards]);
  }

  // 3. Landing sections
  for (const [key, p] of Object.entries(LANDING)) {
    const s = await load(key);
    if (!s) continue;
    patchVariants(s, (c, lang) => deepMerge(c, p[lang]));
    writes.push([key, s]);
  }

  // 4. Model detail pages: area line + intro (images, prices, names untouched)
  for (const id of ["black-star-detail", "bunky-detail", "nova-detail"]) {
    const k = modelKey(id)!;
    const key = `section:${id}:model-details`;
    const s = await load(key);
    if (!s) continue;
    patchVariants(s, (c, lang) => {
      if (typeof c.specs !== "string") return c;
      const marker = lang === "ro" ? "amprentă exterioară" : "external footprint";
      if (c.specs.includes(marker)) return c; // already updated
      const rest = c.specs.replace(/^\s*[\d.,]+\s*(sqm|mp|m²)\s*(-[^\n]*)?\n*/i, "");
      const dim = lang === "ro" ? SIZE[k].dimRo : SIZE[k].dim;
      const head = `${SIZE[k][lang]} - ${dim}, ${LEVEL[k][lang]}`;
      c.specs = `${head}\n\n${INTRO[k][lang]}\n\n${rest}`;
      return c;
    });
    writes.push([key, s]);
  }

  // 5. FAQ
  const faq = await load("section:faq-page:faq-section");
  if (faq) {
    for (const [variant, extra, insul] of [["content_en", FAQ_EN, INSUL_EN], ["content_ro", FAQ_RO, INSUL_RO]] as const) {
      const c = faq[variant];
      if (!c?.faqs) continue;
      for (const f of c.faqs) {
        if (/insulation|izola/i.test(f.question)) f.answer = insul;
      }
      for (const [q, a] of extra) {
        if (!c.faqs.some((f: any) => f.question === q)) c.faqs.push({ question: q, answer: a });
      }
    }
    writes.push(["section:faq-page:faq-section", faq]);
  }

  // 6. SEO defaults in site settings (only the two meta text fields + keywords)
  const settings = await load("site:settings");
  if (settings) {
    settings.defaultMetaDescriptionEn = "TINYPODS builds prefabricated compact homes in Romania: Bunkie 19.2 m², Black Star 24 m² and Nova 32 m² external footprints, with closed-cell insulation, insulated windows and efficient systems.";
    settings.defaultMetaDescriptionRo = "TINYPODS construiește case compacte prefabricate în România: Bunkie 19,2 m², Black Star 24 m² și Nova 32 m² amprentă exterioară, cu izolație cu celule închise, ferestre izolate și sisteme eficiente.";
    settings.defaultKeywords = "tiny homes Romania, modular homes, transportable homes, prefab homes Romania, garden office, guest house, loft tiny house, case modulare, case mici, TINYPODS";
    writes.push(["site:settings", settings]);
  }

  // Backup first; abort if it cannot be saved.
  const backupKey = `backup:content-update:${Date.now()}`;
  if (!(await kvSet(backupKey, backup))) {
    return { ok: false, changed, error: "Could not save backup — nothing was changed." };
  }
  for (const [key, value] of writes) {
    if (!(await kvSet(key, value))) {
      return { ok: false, changed, backupKey, error: `Failed to save ${key}. Backup: ${backupKey}` };
    }
    changed.push(key);
  }
  await kvSet("content:version", Date.now().toString());
  forceClearCMSCache();
  return { ok: true, changed, backupKey };
}
