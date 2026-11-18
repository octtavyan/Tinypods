import type { ModelEntry } from "../contexts/ModelsContext";

// The full content shape of a model detail page's "Model Details" section.
// Mirrors the seeded Black Star / Bunky sections so a NEW model gets a complete,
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
      (sizeLine ? `${sizeLine}\n\n` : "") +
      `Steel Frame - 1.4 mm zinc plated for anticorrosion, strong durability, weight-bearing steel fabrication is 30% to 50% lighter than a wooden equivalent, highly resistant to fire, pest resistance and moisture proof\n\n9 cm Polyurethane Insulation (closed cell) - rigid foam, with a high density of approximately 30-40 kg/m3 and presents an excellent thermal conductivity coefficient, located around the value of λ~0.021 W/(m.K)`,
    details: `18.000 BTU Ac inverter VIVAX - hidden in the wall with 360 degrees air draft with individual controls, works from -20 to +50 heat and cool wifi ready for smart home, night mode\n\n6 chambers Salamander profiles - Salamanader GreenEvolution 76 MD PREMIUM (3 gaskets), profiles made in Germany`,
    baseStructureTitle: "Base structure",
    baseStructureItems: [
      "Metal chassis and walls",
      "Close cell foam insulation",
      "Electrical and plumbing",
      "Salamander tri-panel anti-reflective windows",
      "OSB interior finish",
    ],
    turnkeyTitle: "Turnkey",
    turnkeyItems: [
      "Turnkey",
      "Metal chassis and walls",
      "Close cell foam insulation",
      "Electrical and plumbing",
      "Salamander tri-panel anti-reflective windows",
      "OSB interior finish",
      "Fully equipped bathroom",
      "MDF walls",
      "AC/Boiler with wifi",
      "Interior/exterior lights and outlets",
      "Laminated Floors",
      "Additional Velux windows are available",
    ],
    askForInfoButton: "Ask for more info",
    timelineStep1Title: "Prefabrication",
    timelineStep1Description: "Built with precision in 60 days",
    timelineStep2Title: "Transport",
    timelineStep2Description: "Delivered to you in 2 days.",
    timelineStep3Title: "Delivery",
    timelineStep3Description: "Ready to move-in in 3 days.",
    galleryImages: [],
    mainImage: [],
    timelineImage: [],
  };
}

// Romanian variant of the same section (translated static labels).
export function buildDefaultModelDetailsContentRo(model: ModelEntry) {
  const en = buildDefaultModelDetailsContent(model);
  return {
    ...en,
    askForInfoButton: "Solicită mai multe informații",
    timelineStep1Title: "Prefabricare",
    timelineStep1Description: "Construit cu precizie în 60 de zile",
    timelineStep2Title: "Transport",
    timelineStep2Description: "Livrat în 2 zile.",
    timelineStep3Title: "Livrare",
    timelineStep3Description: "Gata de mutare în 3 zile.",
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
