/**
 * English master copy for the Tinypods redesign.
 *
 * Model name, area (`size`), dimensions, short description and images come from the
 * Models registry / model CMS sections (managed in the admin). Copy that mentions the
 * area uses the `{area}` token, which is filled from the registry at render time.
 * Romanian falls back to this English master until a reviewed RO version is supplied.
 */

export interface FaqItem { q: string; a: string }
export interface FaqGroup { group: string; items: FaqItem[] }

export interface ModelProfile {
  tagline: string;
  heroDescription: string[];
  uses: string[];
  intendedUse: string;
  capacity?: string;
  overviewHeadline: string;
  overview: string[];
  bestUses: { title: string; text: string }[];
  spaceHeadline: string;
  spacePlanning: string[];
  constructionHeadline: string;
  construction: string[];
  comfort: string;
  configHeadline: string;
  configText: string;
  configTopics: string[];
  faqs: FaqItem[];
  finalHeadline: string;
  finalBody: string;
  quoteLabel: string;
  seoTitle: string;
  seoDescription: string;
  /** Row values for the comparison table. */
  bestFor: string;
  /** Levels / layout, shown in the comparison. */
  layout: string;
  /** Card description used on the homepage model cards. */
  cardDescription: string;
}

const SHARED_TECH = [
  "Galvanized steel frame, 1.4 mm, according to the current Tinypods specification.",
  "Closed-cell rigid polyurethane foam insulation. Thickness for walls, roof and floor is confirmed per model in the project specification.",
  "Approximate insulation density: 30–40 kg/m³.",
  "Approximate thermal conductivity: 0.021 W/(m·K).",
  "Novatik METAL CLICK / CLICK S Mat cladding specification available for the exterior system, subject to selected finish.",
  "Premium window and glazing options; exact profile and glazing specification confirmed in your quotation.",
];
export const SHARED_TECHNICAL = SHARED_TECH;


const COMMON_FINAL = {
  finalHeadline: "Make room for what comes next.",
  finalBody: "Tell us where you want to place your Tinypod and how you plan to use it. We will help you compare the models and prepare a proposal around your project.",
  quoteLabel: "Request a quote",
};

/** Exact approved copy per model (see Tinypods third audit). Model facts ({name}, {area}, {dims}) are filled from the Models registry. */
export const MODEL_PROFILES: Record<string, ModelProfile> = {
  "black-star": {
    tagline: "A compact modular space with a dedicated sleeping loft.",
    cardDescription: "A compact modular space with a dedicated sleeping loft.",
    heroDescription: [],
    uses: ["Guest accommodation", "Private retreat", "Compact living"],
    intendedUse: "Guest accommodation / Private retreat / Compact living",
    overviewHeadline: "Overview",
    overview: [
      "{name} measures {dims} externally and has a {area} external footprint. Its main level and dedicated sleeping loft create a compact layout for guest accommodation, a private retreat or selected compact-living projects. The final sleeping arrangement, interior equipment and completion level are confirmed in your quotation.",
    ],
    bestUses: [
      { title: "A private retreat", text: "Create a separate place to rest, read or spend time away from the main house. Select the interior finish and equipment around the way you plan to use the space." },
      { title: "Guest accommodation", text: "Add a separate guest space to a suitable property. Confirm the sleeping arrangement, bathroom and kitchen scope, utilities and local requirements before ordering." },
      { title: "A dedicated workspace", text: "Create separation between work and home. Confirm the furniture, storage, electrical points, lighting and comfort requirements for your intended use." },
    ],
    spaceHeadline: "Space planning",
    spacePlanning: [
      "A compact interior works best when circulation, storage, furniture and utilities are considered together. The approved {name} floor plan should show the main level and sleeping loft clearly.",
    ],
    constructionHeadline: "Construction",
    construction: [
      "{name} uses the Tinypods construction approach: a galvanized steel structural frame, closed-cell rigid polyurethane insulation and a durable exterior cladding system. The exact insulation thickness, window package, services and equipment are confirmed in the approved project specification.",
    ],
    comfort: "",
    configHeadline: "", configText: "", configTopics: [],
    faqs: [
      { q: "What is the external footprint of {name}?", a: "{name} measures {dims} externally, giving it a {area} external footprint. This is not the net usable interior floor area." },
      { q: "Does {name} have a sleeping loft?", a: "Yes. {name} has a main level and a dedicated sleeping loft. Refer to the approved floor plan for the layout and dimensions." },
      { q: "Can {name} be used for guest accommodation?", a: "It can be configured for guest use, subject to the selected sleeping arrangement, bathroom and kitchen specification, utility connections and local requirements." },
      { q: "What is included in the base structure?", a: "The base-structure scope is listed in the approved quotation for your selected model. Ask for an itemised list before confirming your order." },
      { q: "What equipment is included?", a: "Equipment depends on the selected configuration and completion level. Your quotation should list all included equipment and identify optional upgrades separately." },
      { q: "How much does {name} cost?", a: "Pricing depends on the selected completion level, approved equipment, transport and site requirements. Request a quotation for the current price and itemised scope." },
      { q: "What do I need to prepare before delivery?", a: "Site access, ground support, lifting and positioning requirements, and utility connection points need to be assessed for your project. The agreed requirements will be documented before delivery." },
    ],
    ...COMMON_FINAL,
    seoTitle: "{name} {area} Modular Tiny Home with Sleeping Loft | Tinypods",
    seoDescription: "Explore the Tinypods {name}, a {dims} modular tiny home with a {area} external footprint and dedicated sleeping loft. View layouts, specifications and configurations.",
    bestFor: "Guest accommodation, private retreat, compact living",
    layout: "Main level + sleeping loft",
  },
  bunky: {
    tagline: "A compact, single-level modular space for work, guests or a private retreat.",
    cardDescription: "A compact, single-level space for work, guests or a private retreat.",
    heroDescription: [],
    uses: ["Garden office", "Guest accommodation", "Holiday retreat"],
    intendedUse: "Garden office / Guest accommodation / Holiday retreat",
    overviewHeadline: "Overview",
    overview: [
      "{name} measures {dims} externally and has a {area} external footprint. Its single-level layout is designed for projects such as a garden office, guest accommodation or a small holiday retreat. The approved configuration determines the interior equipment, insulation build-up and utility scope.",
    ],
    bestUses: [
      { title: "A garden office", text: "Create a dedicated place for focused work, calls and creative projects. Plan furniture, storage, lighting and electrical points around your working day." },
      { title: "Guest accommodation", text: "Add a separate space for visitors to a suitable property. Confirm the sleeping arrangement, bathroom provision, utilities and local requirements." },
      { title: "A personal retreat", text: "Create a quiet place to read, make, rest or spend time away from the main house. Select finishes and equipment around your intended use." },
    ],
    spaceHeadline: "Space planning",
    spacePlanning: [
      "In a compact footprint, circulation, storage, furniture and services need to work together.",
    ],
    constructionHeadline: "Construction",
    construction: [
      "{name} uses the Tinypods construction approach: a galvanized steel structural frame, closed-cell rigid polyurethane insulation and a durable exterior finish. The insulation thickness for walls, roof and floor is confirmed in the approved {name} technical specification.",
    ],
    comfort: "",
    configHeadline: "", configText: "", configTopics: [],
    faqs: [
      { q: "What is the external footprint of {name}?", a: "{name} measures {dims} externally, giving it a {area} external footprint. This is not the net usable interior floor area." },
      { q: "Is {name} single-level?", a: "Yes. {name} is a single-level model. Refer to the approved floor plan for its internal arrangement." },
      { q: "What can I use {name} for?", a: "{name} is designed for uses such as a garden office, guest accommodation or a private retreat. The selected configuration should match the intended use." },
      { q: "How thick is the insulation?", a: "The approved insulation thickness for the walls, roof and floor is confirmed in the {name} technical specification. Ask the Tinypods team to include these values in your project quotation." },
      { q: "What equipment is included?", a: "Equipment depends on the selected configuration and completion level. Your quotation should list all included equipment and identify optional upgrades separately." },
      { q: "Can {name} be used all year?", a: "Year-round suitability depends on the complete building specification, including insulation build-up, windows, ventilation, heating and cooling, site conditions and local climate. Ask the team to confirm the right configuration for your location." },
      { q: "How much does {name} cost?", a: "Pricing depends on the selected completion level, equipment, transport and site requirements. Request a quotation for the current price and itemised scope." },
    ],
    ...COMMON_FINAL,
    seoTitle: "{name} {area} Single-Level Modular Tiny Home | Tinypods",
    seoDescription: "Discover {name} by Tinypods: a single-level modular building measuring {dims}, with a {area} external footprint. Explore its layout and available configurations.",
    bestFor: "Garden office, guest accommodation, holiday retreat",
    layout: "Single level",
  },
  nova: {
    tagline: "A larger single-level modular layout designed for longer stays.",
    cardDescription: "A larger single-level layout designed for longer stays.",
    heroDescription: [],
    uses: ["Longer stays", "Family accommodation"],
    intendedUse: "Longer stays / Family accommodation",
    capacity: "Up to 4 people",
    overviewHeadline: "Overview",
    overview: [
      "{name} measures {dims} externally and has a {area} external footprint. Its single-level layout is positioned for longer stays and family accommodation. The final sleeping arrangement, kitchen and bathroom specification, equipment and completion level are confirmed in your quotation.",
    ],
    bestUses: [
      { title: "Longer stays", text: "Plan a compact space around daily routines and the equipment needed for comfortable use. Year-round suitability depends on the complete specification and local conditions." },
      { title: "Family accommodation", text: "The approved layout can be configured around the intended sleeping arrangement and the number of people who will use the space. Show the actual plan and sleeping configuration." },
      { title: "A flexible second home", text: "Create a base for longer weekends or seasonal stays. Select equipment and finishes around how you expect to use {name}." },
    ],
    spaceHeadline: "Space planning",
    spacePlanning: [
      "{name}'s {area} external footprint gives the project more room to arrange sleeping, living, kitchen, bathroom and storage functions.",
    ],
    constructionHeadline: "Construction",
    construction: [
      "{name} follows the Tinypods construction approach, using a galvanized steel structural frame, closed-cell rigid polyurethane insulation and a durable metal exterior cladding system. The insulation thickness, windows, services and equipment are confirmed in the approved {name} technical specification.",
    ],
    comfort: "",
    configHeadline: "", configText: "", configTopics: [],
    faqs: [
      { q: "What is the external footprint of {name}?", a: "{name} measures {dims} externally, giving it a {area} external footprint. This is not the net usable interior floor area." },
      { q: "How many people can {name} accommodate?", a: "The current approved configuration is designed for up to four people, subject to the sleeping arrangement shown in the approved floor plan. Confirm the selected configuration before ordering." },
      { q: "Is {name} suitable for year-round living?", a: "Year-round suitability depends on the complete building and equipment specification, local climate, site conditions and utility provision. Ask the team to confirm the specification for your location." },
      { q: "Can {name} be used for family Airbnb accommodation?", a: "{name} may suit family accommodation, subject to the approved sleeping arrangement, kitchen and bathroom specification, utility provision and local accommodation requirements." },
      { q: "What equipment is included?", a: "Equipment depends on the selected configuration and completion level. Your quotation should list all included equipment and identify optional upgrades separately." },
      { q: "How much does {name} cost?", a: "Pricing depends on the selected completion level, equipment, transport and site requirements. Request a quotation for the current price and itemised scope." },
    ],
    ...COMMON_FINAL,
    seoTitle: "{name} {area} Modular Tiny Home | Tinypods",
    seoDescription: "Explore {name} by Tinypods, a {dims} single-level modular home with a {area} external footprint, designed for longer stays and family accommodation.",
    bestFor: "Longer stays, family accommodation",
    layout: "Single level",
  },
};

/** Profile for models added later in the admin (no bespoke copy yet). */
export function genericProfile(description: string): ModelProfile {
  const base = MODEL_PROFILES["black-star"];
  return {
    ...base,
    tagline: description || "A Tinypods modular space.",
    cardDescription: description || "A Tinypods modular space.",
    uses: [], intendedUse: "", capacity: undefined,
    overview: ["{name} uses the Tinypods construction approach. The final interior arrangement and equipment should be selected around the way you intend to use it."],
    bestUses: [],
    spacePlanning: [],
    bestFor: "Discuss with the team",
    layout: "",
    seoTitle: "{name} Modular Home | Tinypods",
    seoDescription: "Explore {name} by Tinypods, a compact modular space built on a galvanized steel frame with closed-cell insulation.",
    faqs: base.faqs.filter((f) => /included|cost|prepare/i.test(f.q)),
  };
}

export const HOME = {
  hero: {
    headline: "Modular tiny homes, designed and built in Romania.",
    text: "Explore compact modular buildings for garden offices, guest accommodation and everyday living. Choose from Black Star, Bunkie and Nova, then define the finishes, equipment and delivery requirements around your project.",
    primary: "Explore the models",
    secondary: "Request a quote",
  },
  cards: { areaNote: "Areas are calculated from the buildings’ external dimensions. They are not net usable interior floor areas.", explore: "Explore" },
  intro: {
    eyebrow: "A NEW WAY TO MAKE SPACE",
    headline: ["More considered space.", "Less unnecessary complexity."],
    body: [
      "Not every project needs a conventional building. Sometimes you need a place to work, a welcoming space for guests, a quieter retreat or a compact place to stay.",
      "Tinypods brings design, manufacturing and practical use together in a modular format. Each model is designed around its footprint, with a construction system focused on structural reliability, insulation and a clean contemporary finish.",
    ],
  },
  included: {
    eyebrow: "CONFIGURATION",
    headline: "Choose the completion level that fits your project.",
    body: "Start with the building structure and envelope, or discuss a more complete interior configuration. The exact scope depends on the selected model and is confirmed in an itemised quotation.",
    items: [
      { title: "Base structure", text: "The building structure and envelope, with the exact included components listed in the approved model specification and quotation." },
      { title: "Turnkey configuration", text: "A more complete interior and equipment package. The exact finishes, fixtures and equipment are listed in the approved model specification and quotation." },
      { title: "Optional upgrades", text: "Additional finishes, equipment or site-related options may be available depending on the model and technical constraints. Availability and pricing are confirmed in your proposal." },
    ],
    cta: "Compare the models",
  },
  difference: {
    eyebrow: "CONSTRUCTION",
    headline: "The details behind a more considered space.",
    intro: "A compact building depends on more than its appearance. Tinypods combines a galvanized steel structure, closed-cell insulation and a durable metal exterior finish. The final specification is confirmed for each model and project.",
    features: [
      { title: "Galvanized steel structure", text: "The structural frame uses galvanized steel profiles. The final structural specification is confirmed for the selected model and project." },
      { title: "Closed-cell insulation", text: "Tinypods uses closed-cell rigid polyurethane foam insulation. Thickness can differ by model and by building element. The approved project specification identifies the values for the walls, roof and floor." },
      { title: "Exterior finish", text: "The specified exterior cladding option includes the Novatik METAL CLICK / CLICK S Mat steel system. The exact finish and colour are confirmed for the selected project." },
      { title: "Configuration", text: "Windows, services, heating and cooling, ventilation and interior equipment depend on the selected model and completion level. The approved quotation identifies what is included." },
    ],
    cta: "Explore construction and materials",
  },
  how: {
    eyebrow: "PROCESS",
    headline: "A clearer path from first conversation to delivery.",
    steps: [
      { title: "Choose your model", text: "Explore the models and tell us how you plan to use your Tinypod." },
      { title: "Define your configuration", text: "Discuss layout requirements, finishes, equipment, utility connections and any available options." },
      { title: "Review your proposal", text: "Receive an itemised proposal covering the selected model, scope, price, delivery assumptions and estimated schedule." },
      { title: "Confirm the project", text: "The agreed specification, commercial terms and schedule are documented before production." },
      { title: "Production", text: "Your Tinypod is prepared to the agreed specification. Project milestones are communicated during the process." },
      { title: "Delivery and positioning", text: "Transport and placement are planned around the building, route, access, lifting requirements and site conditions." },
    ],
    cta: "See how the process works",
  },
  final: {
    headline: "Make room for what comes next.",
    body: "Tell us where you want to place your Tinypod and how you plan to use it. We will help you compare the models and prepare a proposal around your project.",
    primary: "Request a quote",
    secondary: "Ask us a question",
  },
};


export const MODELS_PAGE = {
  title: "Find the space that fits your plans.",
  intro: "Compare the Tinypods modular home range. Black Star combines a main living level with a sleeping loft, Bunkie is a compact single-level model, and Nova offers a longer 32 m² layout. All areas below are external footprints.",
  helpTitle: "Not sure where to start?",
  helpBody: "Tell us how you plan to use your space. We can help you compare the models and understand which configuration makes sense for your site and budget.",
  helpCta: "Get model advice",
  tableCta: "Not sure which model fits? Tell us how you plan to use the space.",
  seoTitle: "Explore Tinypods Models | Black Star, Bunkie & Nova",
  seoDescription: "Compare the Tinypods range of compact modular spaces. Find a model for work, guests or living.",
};

export const CONSTRUCTION = {
  seoTitle: "Modular Home Construction & Insulation | Tinypods Romania",
  seoDescription: "Learn how Tinypods modular buildings are constructed, including galvanized steel framing, closed-cell polyurethane insulation, exterior cladding, windows and chassis.",
  eyebrow: "THE TINYPODS SYSTEM",
  headline: "Good design starts with what you cannot see.",
  intro: [
    "A comfortable modular space depends on more than its appearance. The structure, insulation, exterior protection, windows and service planning all play a part in how the building performs over time.",
    "Tinypods brings these elements together in a compact construction system designed for practical use. The final specification is confirmed for each model and project.",
  ],
  sections: [
    {
      id: "structure", label: "Structure", headline: "A galvanized steel framework.",
      body: [
        "The Tinypods structural system uses galvanized steel profiles. The frame provides the building's structural skeleton and supports the walls, roof and integrated components.",
        "Galvanized protection helps resist corrosion. The final structural design must be appropriate for the selected model, loads, transport conditions and installation site.",
      ],
      specs: [["Steel frame", "1.4 mm galvanized steel, per the current Tinypods specification."]],
      note: "",
    },
    {
      id: "insulation", label: "Insulation", headline: "A continuous layer of closed-cell insulation.",
      body: [
        "Tinypods uses closed-cell rigid polyurethane foam insulation. The thickness of wall, roof and floor insulation can differ between models and is confirmed in the technical documentation for your selected unit.",
        "The material has an approximate thermal conductivity of 0.021 W/(m·K), subject to the supplier specification. This is a material property, not a U-value or a whole-building energy rating. Actual building performance depends on the complete assembly, including joints, windows, doors, roof, floor, ventilation and installation quality.",
      ],
      specs: [["Approximate density", "30–40 kg/m³"], ["Approximate thermal conductivity", "0.021 W/(m·K)"], ["Installed thickness", "Confirmed per model and building element"]],
      note: "",
    },
    {
      id: "cladding", label: "Exterior", headline: "A durable metal finish.",
      body: ["The specified exterior cladding option includes the Novatik METAL CLICK / CLICK S Mat system. Its layered steel construction combines a ZnMg protective coating and a polyester-mat finish. The exact product, colour and finish are confirmed for each project."],
      specs: [], note: "",
    },
    {
      id: "windows", label: "Windows", headline: "Bring the outside into the room.",
      body: ["Windows influence daylight, views, ventilation and the feeling of space. Tinypods uses premium window and glazing solutions, with exact profiles, glass build-up, opening types and dimensions defined by the selected model and configuration."],
      specs: [], note: "",
    },
    {
      id: "chassis", label: "Chassis", headline: "A modular building needs a considered base.",
      body: [
        "Tinypods uses an independent chassis as part of its construction approach. The support and placement solution must be selected according to the building, ground conditions, local requirements and intended use.",
        "Ground screws or other support solutions may be considered where appropriate, subject to a site and engineering assessment. The exact foundation solution is not universal.",
      ],
      specs: [], note: "",
    },
  ],
  transparency: {
    headline: "Know what your specification means.",
    body: "Your quotation should identify the selected model, dimensions, external footprint, structure, insulation, exterior finish, windows, services, equipment, completion level, transport and placement scope. Ask for the technical specification before confirming your order.",
    cta: "Ask for the technical specification",
  },
};

export const HOW_IT_WORKS = {
  seoTitle: "How Tinypods Modular Homes Are Configured and Delivered",
  seoDescription: "Understand the Tinypods process, from model selection and specification to site preparation, off-site production, delivery and placement.",
  headline: "From the first conversation to a space of your own.",
  intro: "A modular project should feel clear from the beginning. We help you choose a model, define the configuration and understand what is required to deliver and position it at your site.",
  steps: [
    { title: "Start with your idea", text: "Tell us what you need: a garden office, guest accommodation, a compact home or something more specific. Share your preferred model, location and intended use." },
    { title: "Choose your model", text: "Compare the models. We will help you understand the differences in external footprint, layout and available configuration." },
    { title: "Define the specification", text: "Discuss the layout, finishes, windows, equipment, utilities and available customisation options. The final specification should be documented before the order is confirmed." },
    { title: "Review your proposal", text: "Receive a proposal that identifies the selected model, included items, optional upgrades, transport assumptions, site requirements, price and estimated schedule." },
    { title: "Prepare the site", text: "Prepare access, ground support and utility connection points according to the agreed technical documentation. Check required permissions with the relevant local authorities and qualified professionals." },
    { title: "Production and quality checks", text: "Your Tinypod is manufactured to the agreed specification. Production milestones and checks are communicated as part of the project." },
    { title: "Delivery and positioning", text: "Transport and positioning are planned around the building's dimensions, weight, route, lifting method and site access. The quotation should clearly identify what is included." },
    { title: "Handover", text: "Review the completed building and agreed scope. Receive the relevant handover information and guidance for the selected equipment and finishes." },
  ],
  cta: "Let's discuss your project.",
  needsTitle: "What we need from you",
  needs: ["Delivery address and access route, including any constraints.", "Your intended use for the building.", "Utility availability at the site.", "Preferred model and completion level.", "Any local permission checks already completed."],
  notIncludedTitle: "What is not automatically included?",
  notIncludedBody: "Permits, site preparation, support works, crane or placement, external utility connections and transport are included only when your quotation lists them. Check the scope of your quotation before ordering.",
};

export const FAQ_MASTER: FaqGroup[] = [
  { group: "Models and sizes", items: [
    { q: "What does external footprint mean?", a: "The area shown for each model is calculated from the building's external dimensions (length × width). It is not the net usable interior floor area." },
    { q: "What are the dimensions of each Tinypods model?", a: "Black Star measures 3.2 × 7.5 m externally (24 m² external footprint) and has a main level with a sleeping loft. Bunkie measures 3.2 × 6 m (19.2 m²) on a single level. Nova measures 3.2 × 10 m (32 m²) on a single level." },
    { q: "Which model has a sleeping loft?", a: "Black Star has a dedicated sleeping loft. Bunkie and Nova are single-level models." },
  ]},
  { group: "General", items: [
    { q: "What is a Tinypod?", a: "A Tinypod is a compact modular building designed for uses such as working, guest accommodation or compact living. Explore the current models to compare their footprints and layouts." },
    { q: "How do I choose the right model?", a: "Start with the intended use, the number of people who will use the space, the equipment required and the available site. Compare the models or contact the team for guidance." },
    { q: "Can I customise the interior?", a: "Selected finishes, equipment and configuration details may be adapted depending on the model and technical constraints. Available options are confirmed in your proposal." },
  ]},
  { group: "Construction and comfort", items: [
    { q: "What is the structure made from?", a: "Tinypods uses a galvanized steel structural frame. The detailed structural specification is confirmed for the selected model." },
    { q: "What insulation does Tinypods use?", a: "Tinypods uses closed-cell rigid polyurethane foam. Its approximate material thermal conductivity is 0.021 W/(m·K). This is a material value, not a whole-building energy rating." },
    { q: "How thick is the insulation?", a: "Installed thickness can differ by model and by building element (wall, roof and floor). The approved project specification for your selected unit identifies the exact values." },
    { q: "Can a Tinypod be used all year?", a: "Year-round suitability depends on the complete specification, including insulation build-up, windows, ventilation, heating and cooling equipment, site conditions and local climate. Ask us to confirm the right configuration for your location." },
    { q: "What are the window thermal performance values?", a: "Window thermal performance (Uw) is a property of the complete window element and depends on its size and configuration. Refer to the supplier datasheet in your technical documentation for the values that apply to your windows." },
    { q: "What exterior cladding is available?", a: "The specified cladding option includes Novatik METAL CLICK / CLICK S Mat. Available products, colours and finishes are confirmed for the selected model." },
    { q: "Can I choose the window arrangement?", a: "Window arrangements are part of the selected model and configuration. Exact profiles, glazing and opening types should be confirmed in the technical specification." },
  ]},
  { group: "Equipment", items: [
    { q: "Is a kitchen included?", a: "Kitchen inclusion depends on the selected configuration. Your quotation should list the kitchen equipment and connections included." },
    { q: "Is a bathroom included?", a: "Bathroom inclusion depends on the selected model and completion level. Ask for an itemised list of sanitary equipment and connections." },
    { q: "Is heating and cooling included?", a: "Heating and cooling equipment should be confirmed in the quotation. Requirements depend on the model, intended use and location." },
    { q: "Are smart-home features available?", a: "Selected smart features may be available depending on the configuration. Discuss your requirements with the Tinypods team." },
  ]},
  { group: "Delivery and placement", items: [
    { q: "How long does production and delivery take?", a: "Timing depends on the selected model, specification, production schedule, transport route and site readiness. Your proposal will include the current estimated schedule." },
    { q: "Can you deliver outside Romania?", a: "Delivery outside Romania may be possible depending on the destination, route, regulations and transport requirements. Share your location so this can be assessed." },
    { q: "What should I prepare before delivery?", a: "Typically, the access route, support and placement solution, and utility connection points need to be planned. Exact requirements depend on the project and are agreed in the technical documentation." },
    { q: "Can the building be transported to my property?", a: "Delivery feasibility depends on the destination, route, building dimensions and weight, access and lifting requirements. Share your location so these details can be assessed." },
    { q: "What foundation or support is required?", a: "The building requires an appropriate support and placement solution. Ground screws or other systems may be considered depending on the site and engineering requirements." },
    { q: "Do I need a building permit?", a: "Requirements depend on the location, land status, building configuration and intended use. Check with the relevant local authority and qualified local professionals before ordering." },
    { q: "Can I relocate my Tinypod later?", a: "Relocation may be possible depending on the model, chassis, transport configuration, route and site access. It should be assessed for the specific project." },
  ]},
  { group: "Pricing and ordering", items: [
    { q: "What is the difference between base structure and turnkey?", a: "The options differ in the scope of finishing and equipment supplied. The exact inclusions, exclusions and optional upgrades are listed per model and confirmed in your quotation." },
    { q: "Are transport and placement included in the price?", a: "Your quotation states clearly whether VAT, transport, crane or placement, site preparation and utility connections are included. Do not assume these are covered unless they are listed." },
    { q: "What warranty do I receive?", a: "Warranty scope, duration and exclusions are specified in your contract and technical documentation. Supplier warranties on individual components can differ from the warranty on the building as a whole." },
    { q: "What are the payment terms?", a: "Payment stages and the validity period of a quotation are set out in your quotation and contract." },
    { q: "How much does a Tinypod cost?", a: "Pricing depends on the model, completion level, selected equipment, finishes, transport and placement requirements. Contact us for a tailored quotation." },
    { q: "What should be included in my quotation?", a: "The quotation should list the building specification, included equipment, optional items, transport, placement, utility connections and any exclusions." },
    { q: "How do I get started?", a: "Contact us with your preferred model, location and intended use. We will help define the next steps." },
  ]},
];

export const NAV = {
  home: "Home", models: "Models", allModels: "All models", system: "The system",
  construction: "Construction & materials", how: "How it works", about: "About", faq: "FAQ", contact: "Contact",
  cta: "Request a quote",
};

export const META: Record<string, { title: string; description: string }> = {
  public: { title: "Tinypods | Modern Modular Tiny Homes", description: "Discover Tinypods modular homes. Explore compact spaces built around contemporary design, steel construction and closed-cell insulation." },
  models: { title: MODELS_PAGE.seoTitle, description: MODELS_PAGE.seoDescription },
  construction: { title: CONSTRUCTION.seoTitle, description: CONSTRUCTION.seoDescription },
  how: { title: HOW_IT_WORKS.seoTitle, description: HOW_IT_WORKS.seoDescription },
  about: { title: "About Tinypods | Thoughtful Modular Living", description: "Discover the Tinypods approach to compact modular spaces, practical design, construction and contemporary living." },
};

/** Replace {name} / {area} tokens. A missing area degrades to a neutral word. */
export function fill(text: string, vars: { name: string; area?: string; dims?: string }): string {
  const area = vars.area?.trim();
  const dims = vars.dims?.trim();
  return text
    .replace(/\{name\}/g, vars.name)
    .replace(/\{area\}/g, area || "compact")
    .replace(/\{dims\}/g, dims || "its stated external dimensions");
}

/** Interface strings used by the redesigned pages (translated automatically for RO). */
export const UI = {
  relatedModels: "Other models", viewModel: "View", floorPlanTitle: "Floor plan", floorPlanSoon: "The approved floor plan for this model will be shown here.", floorPlanIllustrative: "Illustrative layout", photoSoon: "Photography coming soon", deliveryTitle: "Delivery and site planning", deliveryNote: "Site access, ground support, lifting and positioning requirements, and utility connection points need to be assessed for your project. The agreed requirements will be documented before delivery.", askOtherConfigs: "Ask us for the other configurations.", requestQuoteBlock: "Request a quote", quoteBlockText: "Pricing depends on the selected completion level, approved equipment, transport and site requirements. Request a quotation for the current price and itemised scope.", vatIncluded: "VAT included", vatExcluded: "VAT excluded", keySpecs: "Key technical specifications", configInclusions: "Configuration and inclusions",
  floorArea: "External footprint", layout: "Layout",
  footprintNote: "Area is calculated from the building's external dimensions. It is not the net usable interior floor area.",
  help: "Help me choose", mobileScroll: "Scroll the table sideways to compare",
  dimensions: "Dimensions", intendedUse: "Intended use", capacity: "Capacity",
  waysToUse: "Ways to use it", spacePlanning: "Space planning", constructionComfort: "Construction and comfort",
  insulationNote: "Insulation values are material properties, not a whole-building energy rating.",
  constructionLink: "Construction and materials", configuration: "Configuration", questions: "Questions",
  about: "Learn about", compareAll: "Compare all models", explore: "Explore", quote: "Quote", models: "Models",
  compareRange: "Compare the range", bestFor: "Best for", confirmedInQuote: "Confirmed in quotation",
  gallery: "Gallery", photos: "photos", viewAll: "View all photos", noPhotos: "Photos coming soon",
  howItWorks: "How it works", requestQuote: "Request a quote", exploreModels: "Explore the models",
  sectionsNav: "Sections", feature: "Feature", floorPlan: "Floor plan", photoOf: "Photo",
};
