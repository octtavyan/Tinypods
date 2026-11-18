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
}

const SHARED_TECH = [
  "Galvanized steel frame, 1.4 mm, according to the current Tinypods specification.",
  "9 cm closed-cell rigid polyurethane foam insulation.",
  "Approximate insulation density: 30–40 kg/m³.",
  "Approximate thermal conductivity: 0.021 W/(m·K).",
  "Novatik METAL CLICK / CLICK S Mat cladding specification available for the exterior system, subject to selected finish.",
  "Premium window and glazing options; exact profile and glazing specification confirmed in your quotation.",
];
export const SHARED_TECHNICAL = SHARED_TECH;

export const MODEL_PROFILES: Record<string, ModelProfile> = {
  "black-star": {
    tagline: "A compact space with room for more.",
    heroDescription: [
      "{name} is a versatile {area} modular space designed to adapt to different ways of living and working. Use it as a garden office, a welcoming Airbnb or a compact place to slow down and enjoy a simpler routine.",
      "The design brings together a considered footprint, contemporary architecture and a construction system focused on insulation, durability and practical everyday use.",
    ],
    uses: ["Garden office", "Airbnb", "Compact living"],
    intendedUse: "Garden office / Airbnb / Compact living",
    overviewHeadline: "Small footprint. Multiple possibilities.",
    overview: [
      "{name} is designed for people who want to make better use of the space they already have. It can become a separate work environment, a guest space that adds value to a property or a compact retreat away from the main house.",
      "Its {area} footprint offers a defined space without the scale of a conventional building project. The final interior arrangement and equipment should be selected around the way you intend to use it.",
    ],
    bestUses: [
      { title: "A dedicated garden office", text: "Create separation between work and home. A dedicated modular workspace can help establish a quieter routine, with room for the equipment and storage your work requires." },
      { title: "A guest space or Airbnb", text: "Add independent accommodation to a suitable property. Discuss the desired sleeping arrangement, bathroom and kitchen configuration, guest capacity and local requirements before confirming the specification." },
      { title: "Compact living", text: "Create a simpler place to spend time. Select the interior finishes and equipment around your daily routine and the conditions of your site." },
    ],
    spaceHeadline: "Make every part of the footprint count.",
    spacePlanning: [
      "A compact interior works best when circulation, storage, furniture and utilities are considered together. During configuration, the Tinypods team can discuss the way you want to use the space and identify the practical requirements for that purpose.",
    ],
    constructionHeadline: "A structure designed around practical performance.",
    construction: [
      "{name} uses the Tinypods construction approach: a galvanized steel structural frame, a continuous layer of closed-cell rigid polyurethane insulation and a durable exterior cladding system.",
      "The goal is a compact building that combines structural reliability, thermal insulation and a clean architectural finish.",
    ],
    comfort: "The final comfort package depends on the selected {name} configuration. Discuss heating and cooling, ventilation, lighting, sockets, kitchen or bathroom equipment and hot-water requirements with the Tinypods team.",
    configHeadline: "Configure {name} around its purpose.",
    configText: "A workspace, a guest suite and a compact living space have different priorities. Tell us what the building needs to include, and we can prepare a proposal based on the available technical options.",
    configTopics: [
      "Interior wall and floor finishes.", "Furniture and storage.", "Kitchen equipment and connections.", "Bathroom equipment and sanitary connections.",
      "Heating and cooling.", "Lighting and electrical points.", "Smart controls, where available.", "Exterior finish and terrace options, where available.",
    ],
    faqs: [
      { q: "What is {name} designed for?", a: "{name} is a {area} model suited to uses such as a garden office, Airbnb accommodation or compact living. The final configuration should reflect the intended use." },
      { q: "Can I use {name} as a guest accommodation unit?", a: "It can be configured for guest use, subject to the selected bathroom, kitchen, sleeping and utility specification, as well as local planning and accommodation requirements." },
      { q: "Can I customise the interior?", a: "Selected finishes and equipment can be discussed with the Tinypods team. Available choices depend on the model and technical specification." },
      { q: "Is the price fixed?", a: "The final price depends on the selected configuration, equipment, transport and site requirements. Request a tailored quotation for your project." },
      { q: "Can it be placed anywhere?", a: "Placement depends on site access, ground conditions, support requirements, transport feasibility and local regulations. These details should be assessed before ordering." },
    ],
    finalHeadline: "Could {name} work for your plans?",
    finalBody: "Tell us how you want to use your {area} space.",
    quoteLabel: "Request a {name} quote",
    seoTitle: "{name} {area} Modular Home | Tinypods",
    seoDescription: "Explore {name} by Tinypods, a versatile {area} modular space for a garden office, Airbnb or compact living.",
    bestFor: "Garden office, Airbnb, compact living",
  },
  bunky: {
    tagline: "A little space. A lot of possibility.",
    heroDescription: [
      "At {area}, {name} is the most compact model in the Tinypods range. It is designed for projects where a smaller footprint makes sense: a garden office, a guest space or a simple place to step away from the everyday.",
      "Its purpose is straightforward: make a limited area feel considered, useful and comfortable.",
    ],
    uses: ["Garden office", "Airbnb", "Compact living"],
    intendedUse: "Garden office / Airbnb / Compact living",
    overviewHeadline: "The essentials, thoughtfully arranged.",
    overview: [
      "Not every project needs a large footprint. Sometimes the right solution is a separate room for focused work, a compact place for guests or a small retreat that gives you a little more freedom.",
      "{name} is designed around a {area} footprint. Its compact scale makes it a natural starting point for projects where efficient use of space is the priority.",
    ],
    bestUses: [
      { title: "Work from your garden", text: "Create a dedicated place for concentration, calls and creative work. Keep the workday separate from the main living space." },
      { title: "Welcome guests", text: "Add a separate guest space to a suitable property. Confirm the required sleeping arrangement, bathroom provision, utilities and guest capacity when planning the configuration." },
      { title: "Create a personal retreat", text: "Use {name} as a quiet place to read, make, rest or spend time away from the main house. Select finishes and equipment around the way you want to use it." },
    ],
    spaceHeadline: "A compact footprint deserves careful planning.",
    spacePlanning: [
      "In a compact footprint, the relationship between furniture, circulation, storage and services is especially important. The approved {name} floor plan is presented here when available, with clear labels and verified dimensions.",
    ],
    constructionHeadline: "The same considered construction approach.",
    construction: [
      "{name} uses the Tinypods construction philosophy: a galvanized steel frame, closed-cell rigid polyurethane insulation and a durable exterior finish. The compact format does not mean that the building envelope should be treated as an afterthought.",
    ],
    comfort: "The compact layout should be configured around its intended use. Discuss lighting, electrical points, heating and cooling, ventilation, furniture, storage and any required water or sanitary connections with the Tinypods team.",
    configHeadline: "Keep it simple. Make it yours.",
    configText: "{name} is a practical starting point for a focused project. Define what the space needs to do first, then discuss the finishes and equipment that support that purpose.",
    configTopics: [
      "Interior finishes.", "Compact furniture and storage.", "Electrical and lighting layout.", "Heating and cooling.", "Ventilation.",
      "Kitchen or bathroom provisions, where supported by the approved configuration.", "Exterior finish and access options.",
    ],
    faqs: [
      { q: "What is {name}'s floor area?", a: "{name} has a stated floor area of {area}." },
      { q: "What is {name} best suited for?", a: "It is positioned for uses such as a garden office, Airbnb or compact living. The right configuration depends on your intended use." },
      { q: "Can I use it throughout the year?", a: "The building uses the Tinypods insulated construction approach. The suitability of a specific configuration for year-round use depends on the complete specification, heating and cooling equipment, ventilation, site conditions and local climate. Discuss your project with the team." },
      { q: "Can I add a bathroom or kitchen?", a: "Ask the Tinypods team about the configurations supported by the current {name} design. Do not assume that every option is available in every layout." },
      { q: "How do I get a price?", a: "Request a quotation. The price depends on the selected specification, equipment, transport and site requirements." },
    ],
    finalHeadline: "Need a smaller space that works harder?",
    finalBody: "Let's explore what {name} can become.",
    quoteLabel: "Request a {name} quote",
    seoTitle: "{name} {area} Compact Modular Space | Tinypods",
    seoDescription: "Meet {name}, the compact {area} Tinypods model designed for garden offices, guest stays and efficient small-space living.",
    bestFor: "Garden office, Airbnb, compact living",
  },
  nova: {
    tagline: "More room for everyday living.",
    heroDescription: [
      "{name} is the largest model in the current Tinypods range, with {area} designed for more complete stays and everyday use. It is positioned for all-year-round living and family Airbnb accommodation, with capacity for up to four people.",
      "A considered footprint, contemporary design and an insulated construction system come together in a space designed to welcome more of life.",
    ],
    uses: ["All-year living", "Family stays", "Airbnb"],
    intendedUse: "All-year living / Family Airbnb",
    capacity: "Up to 4 people",
    overviewHeadline: "A compact home with space to share.",
    overview: [
      "{name} is designed for projects that need more than a separate room. With {area} of floor area and accommodation for up to four people, it offers the largest footprint in the current Tinypods range.",
      "Use it as a compact living space, a base for longer stays or a family-oriented Airbnb. The final layout, sleeping arrangement, kitchen and bathroom specification should be selected to suit the people who will use it and the way the property will operate.",
    ],
    bestUses: [
      { title: "All-year-round living", text: "A compact place to call home, planned around daily routines and the equipment needed for comfortable use throughout the year. Confirm the full thermal, ventilation and heating/cooling specification for the location." },
      { title: "Family Airbnb", text: "Create a welcoming base for up to four guests. The approved layout and sleeping configuration should be shown clearly so guests understand the available space." },
      { title: "A flexible second home", text: "Make room for longer weekends, seasonal stays or a separate place to spend time. Select the equipment and finishes around the way you expect to use {name}." },
    ],
    spaceHeadline: "More floor area. More ways to arrange the day.",
    spacePlanning: [
      "{name}'s {area} footprint gives the project more room to accommodate the functions of a compact home. The approved plan communicates circulation, sleeping arrangements, living space, kitchen and bathroom positions, storage and window placement when available.",
    ],
    constructionHeadline: "A larger space, built on the Tinypods system.",
    construction: [
      "{name} follows the Tinypods construction approach, using a galvanized steel structural frame, closed-cell rigid polyurethane insulation and a durable metal exterior cladding system. The building specification should be selected with the intended climate, use and site conditions in mind.",
    ],
    comfort: "For a model intended for longer stays, the complete comfort specification matters. Discuss heating and cooling capacity, ventilation, hot water, kitchen and bathroom equipment, electrical layout, lighting, storage and utility connections before confirming the order.",
    configHeadline: "Designed around the way people stay.",
    configText: "A family stay and a permanent living arrangement can require different choices. Tinypods can discuss the available configuration options and prepare a specification around the intended use, subject to the model's technical constraints.",
    configTopics: [
      "Sleeping arrangement for up to four people.", "Kitchen and bathroom specification.", "Storage and furniture.", "Interior floor and wall finishes.",
      "Heating and cooling.", "Ventilation and hot water.", "Electrical and lighting layout.", "Exterior finish and terrace options.",
    ],
    faqs: [
      { q: "How large is {name}?", a: "{name} has a stated floor area of {area}." },
      { q: "How many people can {name} accommodate?", a: "{name} is presented as accommodating up to four people. The final sleeping arrangement should be confirmed in the selected layout." },
      { q: "Is {name} suitable for all-year-round living?", a: "{name} is positioned for all-year-round living. The final suitability depends on the complete building and equipment specification, local climate, site conditions and utility provision. Ask the team to confirm the specification for your location." },
      { q: "Can {name} be used as a family Airbnb?", a: "Yes, it is positioned for family Airbnb use, with capacity for up to four people. Confirm the approved sleeping, kitchen and bathroom configuration and local accommodation requirements." },
      { q: "What equipment is included?", a: "Equipment depends on the selected configuration and completion level. Request an itemised quotation that clearly lists inclusions and optional upgrades." },
    ],
    finalHeadline: "Make room for more.",
    finalBody: "Let's plan your {name}.",
    quoteLabel: "Request a {name} quote",
    seoTitle: "{name} {area} Modular Home | Tinypods",
    seoDescription: "Discover {name}, the {area} Tinypods model designed for all-year living and family Airbnb accommodation for up to four people.",
    bestFor: "All-year living, family Airbnb",
  },
};

/** Profile for models added later in the admin (no bespoke copy yet). */
export function genericProfile(description: string): ModelProfile {
  const base = MODEL_PROFILES["black-star"];
  return {
    ...base,
    tagline: description || "A Tinypods modular space.",
    heroDescription: [
      description ? `{name}. ${description}` : "{name} is part of the Tinypods modular range.",
      "The design brings together a considered footprint, contemporary architecture and a construction system focused on insulation, durability and practical everyday use.",
    ],
    uses: [], intendedUse: "", capacity: undefined,
    overviewHeadline: "Designed for practical everyday use.",
    overview: ["{name} uses the Tinypods construction approach. The final interior arrangement and equipment should be selected around the way you intend to use it."],
    bestUses: [],
    bestFor: "Discuss with the team",
    finalHeadline: "Could {name} work for your plans?",
    finalBody: "Tell us how you want to use the space.",
    seoTitle: "{name} Modular Home | Tinypods",
    seoDescription: "Explore {name} by Tinypods, a compact modular space built on a galvanized steel frame with closed-cell insulation.",
    faqs: base.faqs.filter((f) => /customise|price|placed/i.test(f.q) || /fixed/i.test(f.q)),
  };
}

export const HOME = {
  hero: {
    eyebrow: "MODULAR LIVING, REIMAGINED",
    headline: ["A smaller footprint.", "A better way to live."],
    text: "Meet Tinypods: thoughtfully engineered modular spaces designed to make everyday living simpler. Contemporary architecture, efficient insulation and a flexible approach to space — built around the way you want to live.",
    primary: "Explore the models",
    secondary: "How Tinypods works",
    line: "Models for work, guests and everyday living.",
  },
  intro: {
    eyebrow: "A NEW WAY TO MAKE SPACE",
    headline: ["More considered space.", "Less unnecessary complexity."],
    body: [
      "Not every new beginning needs a conventional building project. Sometimes you need a place to work, a welcoming space for guests, a quieter retreat or a compact home that feels like your own.",
      "Tinypods brings architecture, manufacturing and practical living together in a compact modular format. Each model is designed to make the most of its footprint, while the construction system focuses on structural reliability, thermal insulation and a clean contemporary finish.",
    ],
    cta: "Discover the Tinypods approach",
  },
  models: {
    eyebrow: "FIND YOUR TINYPOD",
    headline: ["Models.", "Different ways to live."],
    intro: "Start with the footprint that fits your plans. Explore the models and find the right balance between space, function and flexibility.",
    notSure: "Not sure which model fits?",
    notSureSub: "Compare the models side by side.",
    cta: "Compare all models",
  },
  difference: {
    eyebrow: "BUILT AROUND PERFORMANCE",
    headline: "The details behind a more considered space.",
    intro: "A compact building has to work hard. That is why the construction system matters as much as the architecture. Tinypods combines a galvanized steel structure, closed-cell insulation and a durable metal cladding system to create a building envelope designed for everyday use.",
    features: [
      { title: "Galvanized steel structure", text: "The structural frame uses galvanized steel profiles, selected for dimensional stability and protection against corrosion. The system is designed to provide a dependable framework for the building." },
      { title: "Closed-cell insulation", text: "A 9 cm layer of rigid closed-cell polyurethane foam forms a continuous insulation layer. Its low thermal conductivity helps reduce heat transfer through the building envelope, while its closed-cell structure helps limit moisture absorption." },
      { title: "Durable exterior finish", text: "The exterior can use the Novatik METAL CLICK / CLICK S Mat steel cladding system, combining a protective ZnMg layer with a coated finish designed for long-term exterior use." },
      { title: "A modular approach", text: "A factory-led construction process allows key building elements to be prepared in a controlled environment before delivery. The final configuration, transport and placement are planned around the site and selected model." },
    ],
    cta: "Explore construction and materials",
  },
  comfort: {
    eyebrow: "COMFORT IS IN THE DETAILS",
    headline: "Designed for the way you spend your day.",
    body: [
      "A good compact space is not only about square metres. It is about natural light, a comfortable indoor environment, practical storage, useful connections and a layout that feels intuitive.",
      "Tinypods models can be configured with selected interior finishes, equipment and services according to the project. Talk to our team about the details that matter most to your intended use.",
    ],
    blocks: [
      { title: "Natural light", text: "Thoughtful window placement and quality glazing help connect the interior with its surroundings. Exact window arrangements vary by model and configuration." },
      { title: "Thermal comfort", text: "The insulated building envelope is designed to help maintain a more stable indoor temperature. Heating and cooling equipment should be selected to suit the model, site and intended use." },
      { title: "Practical interiors", text: "Every square metre should have a purpose. Explore furniture, storage, kitchen and bathroom configurations available for your selected model." },
      { title: "Connected living", text: "Electrical, lighting and utility arrangements are planned as part of the building configuration. Optional smart features can be discussed when preparing your project." },
    ],
  },
  how: {
    eyebrow: "FROM IDEA TO PLACEMENT",
    headline: "A clearer path to your new space.",
    steps: [
      { title: "Choose your model", text: "Explore the models. Tell us how you plan to use your Tinypod and what matters most." },
      { title: "Define your configuration", text: "Discuss finishes, equipment, layout requirements, utility connections and any customisation possibilities with our team." },
      { title: "Confirm your project", text: "We prepare a proposal based on the selected model, configuration, delivery destination and site requirements. The agreed scope, price and schedule are confirmed before production." },
      { title: "Production", text: "Your Tinypod is prepared using the agreed specification. Production details and milestones are communicated during the project." },
      { title: "Delivery and positioning", text: "Transport and placement are coordinated according to the building dimensions, access conditions, lifting requirements and site preparation." },
      { title: "Ready for its next chapter", text: "After positioning and the agreed handover checks, your space is ready for the next stage of use, subject to the selected completion level and utility connections." },
    ],
    cta: "See how the process works",
  },
  placement: {
    eyebrow: "YOUR SPACE, YOUR SETTING",
    headline: "A new space does not have to start with a traditional build.",
    body: "Tinypods is designed around modular construction and planned delivery. Depending on the selected model, configuration and site conditions, placement solutions can be discussed to suit your property.",
    topics: [
      "Ground screws or other suitable support solutions, subject to structural and site assessment.",
      "Delivery access and positioning.",
      "Utility connection planning.",
      "Future relocation feasibility, subject to transport and site conditions.",
      "Potential future expansion or additional units, subject to design and connection requirements.",
    ],
    cta: "Discuss your site",
  },
  custom: {
    eyebrow: "A STARTING POINT, NOT A LIMIT",
    headline: "Choose a model. Make it yours.",
    body: [
      "The standard Tinypods range gives you a clear starting point. Depending on the model and technical constraints, selected finishes, equipment and configuration details can be adapted to your needs.",
      "Whether you are planning a private retreat, guest accommodation or a dedicated work space, our team can help define a practical specification.",
    ],
    cta: "Talk about a custom project",
  },
  final: {
    headline: "Make room for what comes next.",
    body: "Tell us where you want to place your Tinypod and how you plan to use it. We will help you explore the right model and prepare a proposal around your project.",
    primary: "Request a quote",
    secondary: "Ask us a question",
  },
};

export const MODELS_PAGE = {
  title: "Find the space that fits your plans.",
  intro: "Every Tinypod starts with a simple question: what do you need this space to do? Choose a compact place to work, a welcoming guest space or a more complete setting for everyday living. Explore the models and compare their footprints and intended uses.",
  helpTitle: "Not sure where to start?",
  helpBody: "Tell us how you plan to use your space. We can help you compare the models and understand which configuration makes sense for your site and budget.",
  helpCta: "Get model advice",
  seoTitle: "Explore Tinypods Models | Black Star, Bunkie & Nova",
  seoDescription: "Compare the Tinypods range of compact modular spaces. Find a model for work, guests or living.",
};

export const CONSTRUCTION = {
  seoTitle: "Tinypods Construction & Insulation | Steel Frame Modular Homes",
  seoDescription: "Learn about Tinypods construction, including galvanized steel framing, 9 cm closed-cell polyurethane insulation and durable metal cladding.",
  eyebrow: "THE TINYPODS SYSTEM",
  headline: "Good design starts with what you cannot see.",
  intro: [
    "A comfortable modular space depends on more than its appearance. The structure, insulation, exterior protection, windows and service planning all play a part in how the building performs over time.",
    "Tinypods brings these elements together in a compact construction system designed for practical use.",
  ],
  sections: [
    {
      id: "structure", label: "Structure", headline: "A galvanized steel framework.",
      body: [
        "The Tinypods structural system uses galvanized steel profiles. The frame provides the building's structural skeleton and supports the walls, roof and other integrated components.",
        "Galvanized protection is used to help resist corrosion. The final structural design must be appropriate for the selected model, loads, transport conditions and installation site.",
      ],
      specs: [["Steel frame", "1.4 mm galvanized steel, per the current Tinypods specification"]],
      note: "Confirmed for the selected production specification in your quotation.",
    },
    {
      id: "insulation", label: "Insulation", headline: "A continuous layer of closed-cell insulation.",
      body: [
        "Tinypods uses 9 cm of closed-cell rigid polyurethane foam insulation. The material is applied as part of the building envelope to create an insulating layer with a low thermal conductivity.",
        "Closed-cell foam can help limit moisture absorption within the insulation material and reduce unwanted heat transfer. Actual building performance depends on the complete assembly, including joints, windows, doors, roof, floor, ventilation and installation quality.",
      ],
      specs: [["Thickness", "9 cm"], ["Approximate density", "30–40 kg/m³"], ["Approximate thermal conductivity", "0.021 W/(m·K)"]],
      note: "Thermal conductivity is a material property, not a whole-building energy rating.",
    },
    {
      id: "cladding", label: "Exterior", headline: "A durable metal finish.",
      body: ["The specified exterior cladding option includes the Novatik METAL CLICK / CLICK S Mat system. Its layered steel construction combines a ZnMg protective coating and a polyester-mat finish."],
      specs: [["Steel thickness", "0.6 mm"], ["ZnMg protective layer", "120 g/m²"], ["Top coating", "35 micron Polyester Mat"], ["Lower protection", "10 micron polyester"]],
      note: "The exact product, colour and finish are confirmed for each project.",
    },
    {
      id: "windows", label: "Windows", headline: "Bring the outside into the room.",
      body: ["Windows influence daylight, views, ventilation and the feeling of space. Tinypods uses premium window and glazing solutions, with the exact profiles, glass build-up, opening types and dimensions defined by the selected model and configuration."],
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
    body: "We believe product information should be clear. Your quotation should identify the selected model, dimensions, floor area, structure, insulation, exterior finish, windows, services, equipment, completion level, transport and placement scope.",
    cta: "Ask for the technical specification",
  },
};

export const HOW_IT_WORKS = {
  seoTitle: "How Tinypods Modular Homes Are Made and Delivered",
  seoDescription: "Explore the Tinypods process, from choosing a model and defining the specification to production, delivery and placement.",
  headline: "From the first conversation to a space of your own.",
  intro: "A modular project should feel clear from the beginning. We help you choose a model, define the configuration and understand what is required to deliver and position it at your site.",
  steps: [
    { title: "Start with your idea", text: "Tell us what you need: a garden office, guest accommodation, a compact home or something more specific. Share your preferred model, location and intended use." },
    { title: "Choose your model", text: "Compare the models. We will help you understand the differences in floor area, intended use and configuration." },
    { title: "Define the specification", text: "Discuss the layout, finishes, windows, equipment, utilities and any customisation requirements. The final specification should be documented before the order is confirmed." },
    { title: "Review your proposal", text: "Receive a proposal that identifies the selected model, included items, optional upgrades, transport assumptions, site requirements, price and estimated schedule." },
    { title: "Prepare the site", text: "Prepare access, ground support and utility connection points according to the agreed technical documentation. Any required permissions should be checked with the relevant local authorities." },
    { title: "Production and quality checks", text: "Your Tinypod is manufactured to the agreed specification. Production milestones and checks are communicated as part of the project." },
    { title: "Delivery and positioning", text: "Transport and positioning are planned around the building's dimensions, weight, route, lifting method and site access. The quotation should clearly identify what is included." },
    { title: "Handover", text: "Review the completed building and the agreed scope. Receive the relevant handover information and guidance for the selected equipment and finishes." },
  ],
  cta: "Let's discuss your project.",
};

export const FAQ_MASTER: FaqGroup[] = [
  { group: "General", items: [
    { q: "What is a Tinypod?", a: "A Tinypod is a compact modular building designed for uses such as working, guest accommodation or compact living. Explore the current models on the Models page." },
    { q: "How do I choose the right model?", a: "Start with the intended use, the number of people who will use the space, the equipment required and the available site. Compare the models or contact the team for guidance." },
    { q: "Can I customise my Tinypod?", a: "Selected finishes, equipment and configuration details may be adapted depending on the model and technical constraints. The available options will be confirmed in your proposal." },
  ]},
  { group: "Construction and comfort", items: [
    { q: "What is the structure made from?", a: "Tinypods uses a galvanized steel structural frame. The detailed structural specification is confirmed for the selected model." },
    { q: "What insulation is used?", a: "The current stated insulation specification is 9 cm of closed-cell rigid polyurethane foam, with approximate thermal conductivity of 0.021 W/(m·K)." },
    { q: "Is a Tinypod suitable for winter?", a: "The insulated construction is designed to support thermal comfort. Year-round suitability depends on the complete specification, including windows, ventilation, heating and cooling equipment, site conditions and local climate. Ask us to confirm the right configuration for your location." },
    { q: "What exterior finish is available?", a: "The specified cladding system includes Novatik METAL CLICK / CLICK S Mat. Available colours and finishes are confirmed for the selected model." },
    { q: "Are windows included?", a: "Window arrangements are part of the selected model and configuration. Exact profiles, glazing and opening types should be confirmed in the technical specification." },
  ]},
  { group: "Equipment", items: [
    { q: "Does the price include a kitchen?", a: "Kitchen inclusion depends on the selected configuration. Your quotation should list the kitchen equipment and connections included." },
    { q: "Does the price include a bathroom?", a: "Bathroom inclusion depends on the selected model and completion level. Ask for an itemised list of sanitary equipment and connections." },
    { q: "Is heating and cooling included?", a: "Heating and cooling equipment should be confirmed in the quotation. Requirements depend on the model, intended use and location." },
    { q: "Can I add smart-home features?", a: "Selected smart features may be available depending on the configuration. Discuss your requirements with the Tinypods team." },
  ]},
  { group: "Delivery and placement", items: [
    { q: "How long does production and delivery take?", a: "Timing depends on the selected model, specification, production schedule, transport route and site readiness. Your proposal will include the current estimated schedule." },
    { q: "Can you deliver to my property?", a: "Delivery feasibility depends on the destination, route, building dimensions and weight, access and lifting requirements. Share your location so these details can be assessed." },
    { q: "Do I need a foundation?", a: "The building requires an appropriate support and placement solution. Ground screws or other systems may be considered depending on the site and engineering requirements." },
    { q: "Do I need a building permit?", a: "Requirements depend on the location, land status, building configuration and intended use. Check with the relevant local authority and qualified local professionals before ordering." },
    { q: "Can I move the building later?", a: "Relocation may be possible depending on the model, chassis, transport configuration, route and site access. It should be assessed for the specific project." },
  ]},
  { group: "Pricing and ordering", items: [
    { q: "How much does a Tinypod cost?", a: "Pricing depends on the model, completion level, selected equipment, finishes, transport and placement requirements. Contact us for a tailored quotation." },
    { q: "What is included in the quotation?", a: "The quotation should list the building specification, included equipment, optional items, transport, placement, utility connections and any exclusions." },
    { q: "How do I start?", a: "Contact us with your preferred model, location and intended use. We will help define the next steps." },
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
export function fill(text: string, vars: { name: string; area?: string }): string {
  const area = vars.area?.trim();
  return text
    .replace(/\{name\}/g, vars.name)
    .replace(/\{area\}/g, area || "compact");
}

/** Interface strings used by the redesigned pages (translated automatically for RO). */
export const UI = {
  floorArea: "Floor area", dimensions: "Dimensions", intendedUse: "Intended use", capacity: "Capacity",
  waysToUse: "Ways to use it", spacePlanning: "Space planning", constructionComfort: "Construction and comfort",
  insulationNote: "Insulation values are material properties, not a whole-building energy rating.",
  constructionLink: "Construction and materials", configuration: "Configuration", questions: "Questions",
  about: "About", compareAll: "Compare all models", explore: "Explore", quote: "Quote", models: "Models",
  compareRange: "Compare the range", bestFor: "Best for", confirmedInQuote: "Confirmed in quotation",
  gallery: "Gallery", photos: "photos", viewAll: "View all photos", noPhotos: "Photos coming soon",
  howItWorks: "How it works", requestQuote: "Request a quote", exploreModels: "Explore the models",
  sectionsNav: "Sections", feature: "Feature", floorPlan: "Floor plan", photoOf: "Photo",
};
