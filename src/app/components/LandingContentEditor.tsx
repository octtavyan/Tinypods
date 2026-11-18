import { useState, useEffect } from "react";
import {
  FileText, Megaphone, Plus, Trash2, ChevronDown, ChevronUp, ChevronRight,
  Save, Loader2, Sparkles, Languages,
} from "lucide-react";
import { toast } from "sonner@2.0.3";
import {
  useSiteSettings, makeEmptyPromo, getAllPromos, type SiteSettings, type PromoItem,
} from "../contexts/SiteSettingsContext";
import { supabase } from "../utils/supabase/client";
import { forceClearCMSCache } from "../utils/cms-data";
import { kvSet, isEdgeFunctionDown } from "../utils/supabase-direct";
import { API_URL } from "../utils/api-url";
import { getSection, getLocalizedContent } from "../utils/cms-data";
import { aiStatus, aiTranslate, aiGenerateField, aiTranslateText } from "../utils/ai-content";

// Promo bilingual field bases (each has an `En` and `Ro` variant on PromoItem).
const PROMO_TEXT_BASES = ["headline", "sub", "tagline", "body", "primary", "secondary", "footer"] as const;

/**
 * Forms + Promo Modal editor — these two are content, not global settings, and
 * they depend on each other (the promo can point visitors at the active form),
 * so they live together in the dashboard beneath the main pages.
 */
export function LandingContentEditor() {
  const { settings, saveSettings } = useSiteSettings();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(true);
  const [expandedPromos, setExpandedPromos] = useState<Set<string>>(new Set());
  const [aiAvailable, setAiAvailable] = useState(false);
  const [aiBusy, setAiBusy] = useState<string | null>(null);

  useEffect(() => { setDraft(settings); }, [settings]);
  useEffect(() => { aiStatus().then(setAiAvailable); }, []);

  const promos: PromoItem[] = Array.isArray(draft.promos) && draft.promos.length > 0
    ? draft.promos
    : getAllPromos(draft);

  const updateField = (field: keyof SiteSettings, value: string) =>
    setDraft(prev => ({ ...prev, [field]: value }));

  const updatePromo = (id: string, patch: Partial<PromoItem>) => {
    setDraft(prev => ({
      ...prev,
      promos: (prev.promos && prev.promos.length > 0 ? prev.promos : getAllPromos(prev))
        .map(p => p.id === id ? { ...p, ...patch } : p),
    }));
  };

  const addPromo = () => {
    const next = makeEmptyPromo();
    setDraft(prev => ({
      ...prev,
      promos: [...(prev.promos && prev.promos.length > 0 ? prev.promos : getAllPromos(prev)), next],
    }));
    setExpandedPromos(prev => new Set(prev).add(next.id));
  };

  const removePromo = (id: string) => {
    if (!window.confirm("Delete this promo?")) return;
    setDraft(prev => ({
      ...prev,
      promos: (prev.promos && prev.promos.length > 0 ? prev.promos : getAllPromos(prev)).filter(p => p.id !== id),
    }));
  };

  const togglePromoExpanded = (id: string) => {
    setExpandedPromos(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const success = await saveSettings(draft);
      if (success) {
        await kvSet("content:version", Date.now().toString());
        const { data: { session } } = await supabase.auth.getSession();
        if (session && !isEdgeFunctionDown()) {
          try {
            await fetch(`${API_URL}/cache/version`, {
              method: "PUT",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
              body: JSON.stringify({ version: Date.now().toString() }),
            });
          } catch { /* best effort */ }
        }
        forceClearCMSCache();
        toast.success("Saved! Changes will appear across the site.", { duration: 4000 });
      } else {
        toast.error("Failed to save. Please try again.");
      }
    } catch {
      toast.error("Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  // ── AI: translate all EN promo fields into RO ──
  const handleTranslatePromo = async (p: PromoItem) => {
    setAiBusy(`tr:${p.id}`);
    try {
      const enObj: Record<string, string> = {};
      for (const base of PROMO_TEXT_BASES) {
        const v = (p as any)[`${base}En`];
        if (v) enObj[base] = v;
      }
      const roObj = await aiTranslate(enObj, "ro");
      const patch: Partial<PromoItem> = {};
      for (const base of PROMO_TEXT_BASES) {
        if ((roObj as any)?.[base]) (patch as any)[`${base}Ro`] = (roObj as any)[base];
      }
      updatePromo(p.id, patch);
      toast.success("Promo translated EN → RO. Review & Save.", { duration: 4000 });
    } catch (e: any) {
      toast.error(`Translation failed: ${e?.message || e}`);
    } finally {
      setAiBusy(null);
    }
  };

  // ── AI: draft English promo copy (headline/sub/body), then auto-translate ──
  const handleGeneratePromo = async (p: PromoItem) => {
    setAiBusy(`gen:${p.id}`);
    try {
      const context = `Promotional modal for a premium modular tiny-home company. Promo name/brief: "${p.name || "seasonal offer"}".`;
      const [headline, sub, body] = await Promise.all([
        aiGenerateField({ label: "Promo headline (short, punchy)", context, current: p.headlineEn }),
        aiGenerateField({ label: "Promo sub-headline (one supporting line)", context, current: p.subEn }),
        aiGenerateField({ label: "Promo body (2-3 short sentences)", context, current: p.bodyEn, multiline: true }),
      ]);
      updatePromo(p.id, { headlineEn: headline, subEn: sub, bodyEn: body });
      // Auto-translate the freshly generated English into Romanian.
      try {
        const [hRo, sRo, bRo] = await Promise.all([
          aiTranslateText(headline, "ro"),
          aiTranslateText(sub, "ro"),
          aiTranslateText(body, "ro"),
        ]);
        updatePromo(p.id, { headlineRo: hRo, subRo: sRo, bodyRo: bRo });
      } catch { /* best effort */ }
      toast.success("Drafted promo copy (EN + RO). Review & Save.", { duration: 4000 });
    } catch (e: any) {
      toast.error(`Generation failed: ${e?.message || e}`);
    } finally {
      setAiBusy(null);
    }
  };

  return (
    <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 overflow-hidden mb-8">
      {/* Folder header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-800">
        <button onClick={() => setOpen(o => !o)} className="flex items-center gap-3 text-left flex-1">
          <ChevronRight className={`w-4 h-4 text-white/50 transition-transform ${open ? "rotate-90" : ""}`} />
          <div>
            <h2 className="text-white">Landing Content — Forms &amp; Promo</h2>
            <p className="text-[#888888] text-sm">Contact form choice and promotional modal (they work together).</p>
          </div>
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-[#4f46e5] hover:bg-[#4338ca] disabled:bg-[#4f46e5]/50 rounded-lg text-white text-sm transition-colors flex-shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save"}
        </button>
      </div>

      {open && (
        <div className="p-6 space-y-10">
          {/* ── Forms ─────────────────────────────── */}
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-[#818cf8]" />
              <h3 className="text-white">Contact Form</h3>
            </div>
            <p className="text-white/40 text-sm -mt-3">
              Choose which contact/configure form visitors see on the website.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDraft(prev => ({ ...prev, activeFormType: "form1" }))}
                className={`relative p-5 rounded-lg border-2 text-left transition-all ${draft.activeFormType === "form1" ? "border-[#4f46e5] bg-[#4f46e5]/10" : "border-[#2a3142] hover:border-[#4a5568]"}`}
              >
                {draft.activeFormType === "form1" && (
                  <div className="absolute top-3 right-3 w-5 h-5 bg-[#4f46e5] rounded-full flex items-center justify-center"><span className="text-white text-xs">✓</span></div>
                )}
                <p className="text-white text-sm mb-1">Form 1 — Classic</p>
                <p className="text-white/40 text-xs">Model selection, configuration with prices, phone country selector, project type, and location fields.</p>
              </button>
              <button
                type="button"
                onClick={() => setDraft(prev => ({ ...prev, activeFormType: "form2" }))}
                className={`relative p-5 rounded-lg border-2 text-left transition-all ${draft.activeFormType === "form2" ? "border-[#4f46e5] bg-[#4f46e5]/10" : "border-[#2a3142] hover:border-[#4a5568]"}`}
              >
                {draft.activeFormType === "form2" && (
                  <div className="absolute top-3 right-3 w-5 h-5 bg-[#4f46e5] rounded-full flex items-center justify-center"><span className="text-white text-xs">✓</span></div>
                )}
                <p className="text-white text-sm mb-1">Form 2 — Modern Stepper</p>
                <p className="text-white/40 text-xs">Simplified 3-step form with model thumbnail, configuration details (no prices), and minimal contact fields.</p>
              </button>
            </div>

            <div className="border-t border-[#2a3142] pt-5 space-y-4">
              <div>
                <h4 className="text-white text-sm font-medium mb-1">Form 2 — Model Card Images</h4>
                <p className="text-white/40 text-xs">Which gallery photo appears on each model card in the stepper's first step. Empty = model's first gallery image.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <ModelImageField label="Black Star Card" pageId="black-star-detail" value={draft.formModelImageBlackStar || ""} onChange={(url) => updateField("formModelImageBlackStar", url)} />
                <ModelImageField label="Bunkie Card" pageId="bunky-detail" value={draft.formModelImageBunky || ""} onChange={(url) => updateField("formModelImageBunky", url)} />
              </div>
            </div>
          </div>

          {/* ── Promo Modal ───────────────────────── */}
          <div className="space-y-5 border-t border-[#2a3142] pt-8">
            <div className="flex items-center gap-3">
              <Megaphone className="w-5 h-5 text-[#818cf8]" />
              <h3 className="text-white">Promo Modal</h3>
            </div>
            <p className="text-white/40 text-sm -mt-3">
              Visitors see the first enabled promo. Use AI to draft English copy and translate it into Romanian.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs text-white/60 uppercase tracking-wider">Open Delay (ms)</label>
              <input
                type="number"
                min={0}
                value={draft.promoDelayMs}
                onChange={(e) => setDraft(prev => ({ ...prev, promoDelayMs: Number(e.target.value) || 0 }))}
                className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              />
            </div>

            {!aiAvailable && (
              <div className="text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                AI needs the <code className="text-amber-300">ANTHROPIC_API_KEY</code> secret. Add it, then redeploy the Supabase edge function.
              </div>
            )}

            <div className="space-y-3">
              {promos.map((p) => {
                const isOpen = expandedPromos.has(p.id);
                const genBusy = aiBusy === `gen:${p.id}`;
                const trBusy = aiBusy === `tr:${p.id}`;
                return (
                  <div key={p.id} className={`bg-[#1a1f2e] border rounded-lg overflow-hidden transition-colors ${isOpen ? "border-[#4f46e5]/40" : "border-[#2a3142] hover:border-[#3a4258]"}`}>
                    <div role="button" tabIndex={0} onClick={() => togglePromoExpanded(p.id)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); togglePromoExpanded(p.id); } }}
                      className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none">
                      <button type="button" onClick={(e) => { e.stopPropagation(); updatePromo(p.id, { enabled: !p.enabled }); }}
                        className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${p.enabled ? "bg-[#2f8f6f]" : "bg-[#2a3142]"}`} aria-pressed={p.enabled}>
                        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${p.enabled ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-white text-sm truncate">{p.name || "(unnamed promo)"}</p>
                          {p.enabled && <span className="text-[10px] uppercase tracking-wider text-[#2f8f6f] bg-[#2f8f6f]/15 px-1.5 py-0.5 rounded">Live</span>}
                        </div>
                        {!isOpen && (p.headlineEn || p.subEn) && (
                          <p className="text-white/40 text-xs truncate mt-0.5">{[p.headlineEn, p.subEn].filter(Boolean).join(" — ")}</p>
                        )}
                      </div>
                      <span className="p-1.5 text-white/60">{isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); removePromo(p.id); }} className="p-1.5 text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></button>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-4 border-t border-[#2a3142] pt-4 space-y-4">
                        <div className="space-y-1">
                          <label className="text-[10px] text-white/50 uppercase tracking-wider">Internal Name</label>
                          <input type="text" value={p.name} onChange={(e) => updatePromo(p.id, { name: e.target.value })} placeholder="e.g. Summer Sale 2025"
                            className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                        </div>

                        {/* AI actions for this promo */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <button type="button" onClick={() => handleGeneratePromo(p)} disabled={aiBusy !== null}
                            title={aiAvailable ? "Draft English headline, sub-headline & body, then auto-translate" : "Requires ANTHROPIC_API_KEY — add the key and redeploy"}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] hover:from-[#6d28d9] hover:to-[#4338ca] disabled:opacity-40 rounded-lg text-white text-xs transition-colors">
                            <Sparkles className="w-3.5 h-3.5" />{genBusy ? "Generating…" : "AI: Draft copy (EN)"}
                          </button>
                          <button type="button" onClick={() => handleTranslatePromo(p)} disabled={aiBusy !== null}
                            title={aiAvailable ? "Translate all English promo fields into Romanian" : "Requires ANTHROPIC_API_KEY — add the key and redeploy"}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 disabled:opacity-40 rounded-lg text-white/90 text-xs transition-colors">
                            <Languages className="w-3.5 h-3.5" />{trBusy ? "Translating…" : "AI: Fill RO from EN"}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {(["En", "Ro"] as const).map((suffix) => (
                            <div key={suffix} className="space-y-3">
                              <h5 className="text-white/80 text-xs uppercase tracking-wider">{suffix === "En" ? "English" : "Romanian"}</h5>
                              {([["Headline", `headline${suffix}`], ["Sub-headline", `sub${suffix}`], ["Tagline", `tagline${suffix}`]] as const).map(([label, key]) => (
                                <div key={key} className="space-y-1">
                                  <label className="text-[10px] text-white/50 uppercase tracking-wider">{label}</label>
                                  <input type="text" value={(p as any)[key] || ""} onChange={(e) => updatePromo(p.id, { [key]: e.target.value } as any)}
                                    className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                                </div>
                              ))}
                              <div className="space-y-1">
                                <label className="text-[10px] text-white/50 uppercase tracking-wider">Body</label>
                                <textarea value={(p as any)[`body${suffix}`] || ""} onChange={(e) => updatePromo(p.id, { [`body${suffix}`]: e.target.value } as any)} rows={3}
                                  className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568] resize-none" />
                              </div>
                              {([["Primary Button", `primary${suffix}`], ["Secondary Button", `secondary${suffix}`], ["Footer Note", `footer${suffix}`]] as const).map(([label, key]) => (
                                <div key={key} className="space-y-1">
                                  <label className="text-[10px] text-white/50 uppercase tracking-wider">{label}</label>
                                  <input type="text" value={(p as any)[key] || ""} onChange={(e) => updatePromo(p.id, { [key]: e.target.value } as any)}
                                    className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                        <PromoImagePicker promo={p} updatePromo={updatePromo} />
                        <PromoPreviewCard promo={p} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button type="button" onClick={addPromo}
              className="w-full flex items-center justify-center gap-2 bg-[#2f8f6f] hover:bg-[#267559] text-white rounded-lg px-4 py-3 text-sm transition-colors">
              <Plus className="w-4 h-4" /> Add Promo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Helpers moved from SiteSettingsEditor (promo images + preview).
// ──────────────────────────────────────────────────────────────────────────────

interface GalleryImage { id: string; url: string; }

const MODEL_GALLERIES = [
  { key: "black-star", label: "BlackStar", pageId: "black-star-detail" },
  { key: "bunky", label: "Bunkie", pageId: "bunky-detail" },
] as const;

function PromoImagePicker({ promo, updatePromo }: { promo: PromoItem; updatePromo: (id: string, patch: Partial<PromoItem>) => void; }) {
  const [activeModel, setActiveModel] = useState<string>(MODEL_GALLERIES[0].key);
  const [galleries, setGalleries] = useState<Record<string, GalleryImage[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const result: Record<string, GalleryImage[]> = {};
      for (const m of MODEL_GALLERIES) {
        try {
          const section = await getSection(m.pageId, "Model Details");
          const en = getLocalizedContent(section, "en");
          const imgs: any[] = en?.galleryImages || [];
          result[m.key] = imgs.filter((x) => x && x.url).map((x, i) => ({ id: x.id || `${m.key}-${i}`, url: x.url }));
        } catch { result[m.key] = []; }
      }
      if (mounted) { setGalleries(result); setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const assign = (slot: 1 | 2, url: string) => updatePromo(promo.id, slot === 1 ? { imageOneUrl: url } : { imageTwoUrl: url });
  const images = galleries[activeModel] || [];

  return (
    <div className="mt-4 pt-4 border-t border-[#2a3142] space-y-3">
      <div>
        <p className="text-white/80 text-xs uppercase tracking-wider">Modal Images (optional)</p>
        <p className="text-white/40 text-[11px] mt-0.5">Pick up to two stock-model photos to show side-by-side. Display only — no links.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {([1, 2] as const).map((slot) => {
          const url = slot === 1 ? promo.imageOneUrl : promo.imageTwoUrl;
          return (
            <div key={slot} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-white/50 uppercase tracking-wider">Image {slot}</span>
                {url && <button type="button" onClick={() => assign(slot, "")} className="text-[10px] text-red-400 hover:text-red-300">Clear</button>}
              </div>
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#0f1421] border border-[#2a3142] flex items-center justify-center">
                {url ? <img src={url} alt="" className="w-full h-full object-cover" /> : <span className="text-white/25 text-[11px]">Empty</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        {MODEL_GALLERIES.map((m) => (
          <button key={m.key} type="button" onClick={() => setActiveModel(m.key)}
            className={`px-3 py-1.5 rounded-md text-xs transition-colors ${activeModel === m.key ? "bg-[#4f46e5] text-white" : "bg-[#0f1421] text-white/50 hover:text-white border border-[#2a3142]"}`}>
            {m.label}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="flex items-center gap-2 text-white/40 text-xs py-4"><Loader2 className="w-4 h-4 animate-spin" /> Loading galleries…</div>
      ) : images.length === 0 ? (
        <p className="text-white/40 text-xs py-4">No images found in this gallery.</p>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-56 overflow-y-auto p-1">
          {images.map((img) => {
            const inSlot1 = promo.imageOneUrl === img.url;
            const inSlot2 = promo.imageTwoUrl === img.url;
            return (
              <div key={img.id} className={`relative group rounded-md overflow-hidden border ${inSlot1 || inSlot2 ? "border-[#4f46e5]" : "border-[#2a3142]"}`}>
                <div className="aspect-square bg-[#0f1421]"><img src={img.url} alt="" className="w-full h-full object-cover" loading="lazy" /></div>
                {(inSlot1 || inSlot2) && <span className="absolute top-1 left-1 text-[9px] bg-[#4f46e5] text-white rounded px-1 py-0.5">{inSlot1 ? "1" : "2"}</span>}
                <div className="absolute inset-x-0 bottom-0 flex opacity-0 group-hover:opacity-100 transition-opacity">
                  <button type="button" onClick={() => assign(1, img.url)} className="flex-1 bg-black/70 hover:bg-[#4f46e5] text-white text-[10px] py-1">1</button>
                  <button type="button" onClick={() => assign(2, img.url)} className="flex-1 bg-black/70 hover:bg-[#4f46e5] text-white text-[10px] py-1 border-l border-white/10">2</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ModelImageField({ label, pageId, value, onChange }: { label: string; pageId: string; value: string; onChange: (url: string) => void; }) {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const section = await getSection(pageId, "Model Details");
        const en = getLocalizedContent(section, "en");
        const imgs: any[] = en?.galleryImages || [];
        if (mounted) setImages(imgs.filter((x) => x && x.url).map((x, i) => ({ id: x.id || `${pageId}-${i}`, url: x.url })));
      } catch { if (mounted) setImages([]); }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [pageId]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs text-white/60 uppercase tracking-wider">{label}</label>
        {value && <button type="button" onClick={() => onChange("")} className="text-[10px] text-red-400 hover:text-red-300">Clear</button>}
      </div>
      <div className="flex items-center gap-3">
        <div className="w-24 h-[72px] rounded-lg overflow-hidden bg-[#0f1421] border border-[#2a3142] flex items-center justify-center flex-shrink-0">
          {value ? <img src={value} alt="" className="w-full h-full object-cover" /> : <span className="text-white/25 text-[10px] text-center px-1">First gallery image</span>}
        </div>
        <button type="button" onClick={() => setOpen((o) => !o)} className="px-3 py-2 bg-[#0f1421] hover:bg-[#161c2b] border border-[#2a3142] rounded-lg text-white/70 text-xs transition-colors">
          {open ? "Close gallery" : "Choose from gallery"}
        </button>
      </div>
      {open && (loading ? (
        <div className="flex items-center gap-2 text-white/40 text-xs py-3"><Loader2 className="w-4 h-4 animate-spin" /> Loading gallery…</div>
      ) : images.length === 0 ? (
        <p className="text-white/40 text-xs py-3">No images found in this gallery.</p>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto p-1">
          {images.map((img) => (
            <button key={img.id} type="button" onClick={() => { onChange(img.url); setOpen(false); }}
              className={`relative rounded-md overflow-hidden border aspect-square bg-[#0f1421] ${value === img.url ? "border-[#4f46e5] ring-1 ring-[#4f46e5]" : "border-[#2a3142] hover:border-[#4a5568]"}`}>
              <img src={img.url} alt="" className="w-full h-full object-cover" loading="lazy" />
              {value === img.url && <span className="absolute top-1 left-1 text-[9px] bg-[#4f46e5] text-white rounded px-1">✓</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function PromoPreviewCard({ promo }: { promo: PromoItem }) {
  const [lang, setLang] = useState<'en' | 'ro'>('en');
  const ro = lang === 'ro';
  const headline = ro ? promo.headlineRo : promo.headlineEn;
  const sub = ro ? promo.subRo : promo.subEn;
  const tagline = ro ? promo.taglineRo : promo.taglineEn;
  const body = ro ? promo.bodyRo : promo.bodyEn;
  const primary = ro ? promo.primaryRo : promo.primaryEn;
  const secondary = ro ? promo.secondaryRo : promo.secondaryEn;
  const footer = ro ? promo.footerRo : promo.footerEn;

  return (
    <div className="mt-4 pt-4 border-t border-[#2a3142]">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] text-white/50 uppercase tracking-wider">Live Preview (as visitors see it)</span>
        <div className="flex bg-[#0f1421] border border-[#2a3142] rounded overflow-hidden text-[10px]">
          {(['en', 'ro'] as const).map(l => (
            <button key={l} type="button" onClick={() => setLang(l)}
              className={`px-2 py-1 uppercase tracking-wider transition-colors ${lang === l ? 'bg-[#2f8f6f] text-white' : 'text-white/50 hover:text-white'}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="bg-gradient-to-br from-gray-700 to-gray-900 rounded-xl p-4 flex justify-center">
        <div className="w-full max-w-[400px] bg-white rounded-[18px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.4)] p-6 text-black relative">
          <button type="button" disabled className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-black/40" aria-hidden>✕</button>
          <div className="flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-[#e8f5f0] flex items-center justify-center mb-3"><span className="text-[#2f8f6f]" style={{ fontSize: 18 }}>☀</span></div>
            <h2 style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.15, color: '#0a0a0a' }}>{headline || <span className="text-black/30 italic">Headline</span>}</h2>
            <p className="mt-1.5 text-black/80" style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.35 }}>{sub || <span className="text-black/30 italic">Sub-headline</span>}</p>
            {tagline && <p className="mt-3 italic text-[#2f8f6f]" style={{ fontSize: 15, lineHeight: 1.35 }}>“{tagline}”</p>}
            {body && <p className="mt-3 text-black/70" style={{ fontSize: 12.5, lineHeight: 1.55 }}>{body}</p>}
            {(promo.imageOneUrl || promo.imageTwoUrl) && (
              <div className="w-full mt-3 grid grid-cols-2 gap-2">
                {[promo.imageOneUrl, promo.imageTwoUrl].map((url, i) => url ? (
                  <div key={i} className="aspect-[4/3] overflow-hidden rounded-[10px] bg-[#f1f1f0]"><img src={url} alt="" className="w-full h-full object-cover" /></div>
                ) : <div key={i} />)}
              </div>
            )}
            <div className="w-full mt-4 flex flex-col gap-2">
              <div className="w-full rounded-[10px] bg-[#2f8f6f] text-white text-center" style={{ fontSize: 13, fontWeight: 700, padding: '9px 16px' }}>{primary || 'Primary Button'}</div>
              <div className="w-full rounded-[10px] bg-[#f1f1f0] text-black/80 text-center" style={{ fontSize: 13, padding: '9px 16px' }}>{secondary || 'Secondary Button'}</div>
            </div>
            {footer && <p className="mt-3 uppercase text-black/45" style={{ fontSize: 10, letterSpacing: '0.04em' }}>{footer}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
