// AI helpers for automated translation + content generation, powered by Claude.
// Requires the ANTHROPIC_API_KEY secret (set via the Make settings / secret card).

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-5";

// Names / brands / technical tokens that must NEVER be translated.
const PROTECTED_TERMS = [
  "Black Star", "Blackstar", "Bunkie", "Bunky", "Nova", "tinyPODS", "Tinypods",
  "Salamander", "GreenEvolution", "VIVAX", "Velux", "OSB", "MDF", "BTU", "AC", "wifi",
];

export function hasAIKey(): boolean {
  return !!Deno.env.get("ANTHROPIC_API_KEY")?.trim();
}

async function callClaude(system: string, user: string, maxTokens = 4000): Promise<string> {
  const key = Deno.env.get("ANTHROPIC_API_KEY")?.trim();
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");

  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Claude ${res.status}: ${t.slice(0, 300)}`);
  }
  const data = await res.json();
  return data?.content?.[0]?.text ?? "";
}

// Strip ```json fences / stray prose and parse JSON out of a model response.
function parseJson(raw: string): any {
  let s = (raw || "").trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  const first = s.indexOf("{");
  const last = s.lastIndexOf("}");
  if (first !== -1 && last !== -1) s = s.slice(first, last + 1);
  return JSON.parse(s);
}

/**
 * Translate the human-readable string VALUES of an object between EN and RO,
 * preserving keys, structure, arrays, URLs, prices and protected brand terms.
 */
export async function aiTranslate(content: any, targetLang: "ro" | "en" = "ro"): Promise<any> {
  const langName = targetLang === "ro" ? "Romanian" : "English";
  const system = [
    `You are a professional translator for a premium modular tiny-home company.`,
    `Translate the VALUES of the given JSON into ${langName}.`,
    `RULES:`,
    `- Preserve the JSON structure and every key exactly.`,
    `- Translate only natural-language text. Keep technical meaning precise and marketing tone confident but clean.`,
    `- DO NOT translate or alter: URLs, image/media objects and arrays, email addresses, currency/prices (e.g. "€20,000"), numbers, units (sqm, mm, cm, kg/m3, BTU, W/(m.K)).`,
    `- DO NOT translate these proper nouns/brands: ${PROTECTED_TERMS.join(", ")}.`,
    `- If a value is already in ${langName}, keep it.`,
    `- Return ONLY valid minified JSON. No markdown, no commentary.`,
  ].join("\n");

  const raw = await callClaude(system, JSON.stringify(content), 6000);
  return parseJson(raw);
}

/**
 * Generate English text for a SINGLE content field, given its label and some
 * surrounding context (page/section, other field values, optional current draft).
 * Returns a plain string — the caller decides where it goes and can then translate.
 */
export async function aiGenerateField(input: {
  label: string;
  context?: string;
  current?: string;
  multiline?: boolean;
}): Promise<string> {
  const { label, context = "", current = "", multiline = false } = input;

  const system = [
    `You write website copy for a premium modular tiny-home company (steel-frame prefab homes).`,
    `Write content for ONE field only. Return PLAIN TEXT — no JSON, no markdown, no quotes, no labels.`,
    multiline
      ? `This is a multi-line field: you may use short paragraphs separated by blank lines.`
      : `This is a short single-line field: return one concise line.`,
    `Keep the confident, clean marketing voice. Keep brand/technical terms unchanged (Salamander, VIVAX, Velux, OSB, MDF, BTU).`,
    `Write in English.`,
  ].join("\n");

  const user = JSON.stringify({
    field: label,
    context,
    currentDraft: current,
    instruction: current
      ? "Improve and polish the current draft, keeping its intent."
      : "Write this field from scratch, consistent with the context.",
  });

  const raw = await callClaude(system, user, 1500);
  // Strip accidental surrounding quotes/fences.
  return (raw || "").trim().replace(/^```[a-z]*\n?|\n?```$/gi, "").replace(/^"|"$/g, "").trim();
}

/**
 * Generate a full model detail content set (EN + RO) plus landing-card fields,
 * styled after the reference models so it matches the site's voice and shape.
 */
export async function aiGenerateModel(input: {
  name: string;
  brief?: string;
  size?: string;
  dimensions?: string;
  references: any[]; // existing models' "Model Details" content used as style/shape guide
}): Promise<any> {
  const { name, brief = "", size = "", dimensions = "", references = [] } = input;

  const system = [
    `You generate website content for a premium modular tiny-home company (steel-frame prefab homes).`,
    `You will receive reference content from EXISTING models. Produce content for a NEW model that matches`,
    `their structure, tone, level of technical detail and formatting (including \\n\\n paragraph breaks in specs/details).`,
    `Return ONLY valid minified JSON, no markdown, with EXACTLY this shape:`,
    `{"card":{"size":string,"dimensions":string,"descriptionEn":string,"descriptionRo":string},`,
    `"en":{"name":string,"specs":string,"details":string,"baseStructureTitle":string,"baseStructureItems":string[],"turnkeyTitle":string,"turnkeyItems":string[],"baseStructurePrice":string,"baseStructurePriceVat":string,"turnkeyPrice":string,"turnkeyPriceVat":string},`,
    `"ro":{ same keys as "en", translated to Romanian }}`,
    `Keep brand/technical terms (Salamander, VIVAX, Velux, OSB, MDF, BTU) unchanged in both languages.`,
    `Base prices should be realistic placeholders proportional to the model size relative to the references (admin will adjust). Use "€" formatting like the references.`,
    `Keep specs/details technically consistent with the references (steel frame gauge, polyurethane insulation, Salamander profiles, VIVAX AC), adapting figures sensibly to this model's size.`,
  ].join("\n");

  const user = JSON.stringify({
    newModel: { name, brief, size, dimensions },
    referenceModels: references,
  });

  const raw = await callClaude(system, user, 6000);
  return parseJson(raw);
}
