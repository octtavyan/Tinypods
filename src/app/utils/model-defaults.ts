import type { ModelEntry } from "../contexts/ModelsContext";

// The full content shape of a model detail page's "Model Details" section.
// Mirrors the seeded Black Star / Bunkie sections so a NEW model gets a complete,
// editable page (prices, specs, details, inclusions, timeline, galleries).
export function buildDefaultModelDetailsContent(model: ModelEntry) {
  const sizeLine = [model.size, model.dimensions].filter(Boolean).join(" - ");
  return {
    name: model.nameEn,
    baseStructurePrice: "",
    baseStructurePriceVat: "",
    turnkeyPrice: "",
    turnkeyPriceVat: "",
    specs:
      (sizeLine ? `${sizeLine}\n\nArea is calculated from the building's external dimensions. It is not the net usable interior floor area.\n\n` : "") +
      `Steel frame - Galvanized steel structural frame (1.4 mm, according to the current Tinypods specification). Final structural details are confirmed in the project specification.\n\nClosed-cell polyurethane insulation - Rigid closed-cell foam, approximate density 30-40 kg/m3 and thermal conductivity of about 0.021 W/(m.K) (material value, not a whole-building rating). Thickness for walls, roof and floor is confirmed per model in the project specification.`,
    details: `Equipment and finishes - Windows, heating and cooling, ventilation, kitchen, bathroom and interior finishes depend on the selected configuration. Standard and optional items are listed in your quotation.`,
    baseStructureTitle: "Base structure",
    baseStructureItems: [] as string[],
    turnkeyTitle: "Turnkey",
    turnkeyItems: [] as string[],
    askForInfoButton: "Ask for more info",
    timelineStep1Title: "Production",
    timelineStep1Description: "Built to the agreed specification.",
    timelineStep2Title: "Transport",
    timelineStep2Description: "Planned around the route and site access.",
    timelineStep3Title: "Placement",
    timelineStep3Description: "Timing is confirmed in your proposal.",
    galleryImages: [],
    mainImage: [],
    timelineImage: [],
  };
}

// Romanian variant of the same section (translated static labels).
export function buildDefaultModelDetailsContentRo(model: ModelEntry) {
  const en = buildDefaultModelDetailsContent(model);
  const sizeLine = [model.size, model.dimensions].filter(Boolean).join(" - ");
  return {
    ...en,
    specs:
      (sizeLine ? `${sizeLine}\n\nSuprafața este calculată din dimensiunile exterioare ale clădirii. Nu reprezintă suprafața utilă interioară netă.\n\n` : "") +
      `Cadru metalic - Cadru structural din oțel galvanizat (1,4 mm, conform specificației Tinypods actuale). Detaliile structurale finale sunt confirmate în specificația proiectului.\n\nIzolație din poliuretan cu celule închise - Spumă rigidă cu celule închise, densitate aproximativă 30-40 kg/m3 și conductivitate termică de aproximativ 0,021 W/(m.K) (valoare a materialului, nu o clasă energetică a întregii clădiri). Grosimea pentru pereți, acoperiș și pardoseală este confirmată pe model în specificația proiectului.`,
    details: `Echipamente și finisaje - Ferestrele, încălzirea și răcirea, ventilația, bucătăria, baia și finisajele interioare depind de configurația aleasă. Elementele standard și cele opționale sunt listate în oferta dumneavoastră.`,
    askForInfoButton: "Solicită mai multe informații",
    timelineStep1Title: "Producție",
    timelineStep1Description: "Construit conform specificației agreate.",
    timelineStep2Title: "Transport",
    timelineStep2Description: "Planificat în funcție de traseu și accesul pe amplasament.",
    timelineStep3Title: "Amplasare",
    timelineStep3Description: "Termenul este confirmat în oferta dumneavoastră.",
  };
}

// The KV record for a model's "Model Details" section.
export function buildDefaultModelSection(model: ModelEntry) {
  const content = buildDefaultModelDetailsContent(model);
  const contentRo = buildDefaultModelDetailsContentRo(model);
  return {
    key: "model-details",
    sectionKey: `section:${model.id}:model-details`,
    record: {
      id: `${model.id}:model-details`,
      pageId: model.id,
      sectionName: "Model Details",
      content,
      content_en: content,
      content_ro: contentRo,
    },
  };
}
