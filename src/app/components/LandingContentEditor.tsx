import { useState, useEffect } from "react";
import {
  FileText, Megaphone, Plus, Trash2, ChevronDown, ChevronUp, ChevronRight,
  Save, Loader2, Sparkles, Languages, Check, Image as ImageIcon,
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
import { useModels } from "../contexts/ModelsContext";
import { useModelCatalog, selectPromoModels } from "../contexts/useModelCatalog";
import { PromoCard } from "./PromoModal";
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

  const { enabledModels } = useModels();
  const catalog = useModelCatalog();

  const setFormModelImage = (modelId: string, url: string) =>
    setDraft(prev => ({
      ...prev,
      formModelImages: { ...(prev.formModelImages || {}), [modelId]: url },
      ...(modelId === "black-star-detail" ? { formModelImageBlackStar: url } : {}),
      ...(modelId === "bunky-detail" ? { formModelImageBunky: url } : {}),
    }));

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
      const featured = selectPromoModels(p, catalog).map(m => m.nameEn).join(", ");
      const context = `Promotional modal for a premium modular tiny-home company. Promo name/brief: "${p.name || "seasonal offer"}". Featured models: ${featured || "all models"}.`;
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
                {enabledModels.map((m) => (
                  <ModelImageField
                    key={m.id}
                    label={`${m.nameEn} Card`}
                    pageId={m.id}
                    value={draft.formModelImages?.[m.id] || (m.id === "black-star-detail" ? draft.formModelImageBlackStar : m.id === "bunky-detail" ? draft.formModelImageBunky : "") || ""}
                    onChange={(url) => setFormModelImage(m.id, url)}
                  />
                ))}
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
              Visitors see the first enabled promo. Choose which models it features: when they click interested they go through the configurator for exactly those models. New models are picked up automatically.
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

                        <div className="space-y-1">
                          <label className="text-[10px] text-white/50 uppercase tracking-wider">Valid until (required for the promo to show)</label>
                          <input type="date" value={p.expiresAt || ""} onChange={(e) => updatePromo(p.id, { expiresAt: e.target.value })}
                            className="w-full md:w-60 bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                          <p className="text-white/40 text-xs">Promos without a current end date are hidden automatically. State eligible models, price, VAT and inclusions in the body text.</p>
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
                        <PromoModelsPicker promo={p} updatePromo={updatePromo} />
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

async function loadGallery(pageId: string): Promise<GalleryImage[]> {
  try {
    const section = await getSection(pageId, "Model Details");
    const en = getLocalizedContent(section, "en");
    const imgs: any[] = en?.galleryImages || [];
    return imgs.filter((x) => x && x.url).map((x, i) => ({ id: x.id || `${pageId}-${i}`, url: x.url }));
  } catch {
    return [];
  }
}

function PromoModelsPicker({ promo, updatePromo }: { promo: PromoItem; updatePromo: (id: string, patch: Partial<PromoItem>) => void; }) {
  const catalog = useModelCatalog();
  const allModels = promo.allModels !== false;
  const picked = new Set(promo.modelIds || []);
  const [editing, setEditing] = useState<string | null>(null);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);

  useEffect(() => {
    if (!editing) return;
    let alive = true;
    setLoadingGallery(true);
    loadGallery(editing).then((g) => { if (alive) { setGallery(g); setLoadingGallery(false); } });
    return () => { alive = false; };
  }, [editing]);

  const setMode = (all: boolean) =>
    updatePromo(promo.id, {
      allModels: all,
      modelIds: all || (promo.modelIds && promo.modelIds.length > 0) ? promo.modelIds : catalog.map((m) => m.id),
    });

  const toggle = (id: string) => {
    if (allModels) {
      updatePromo(promo.id, { allModels: false, modelIds: catalog.map((m) => m.id).filter((x) => x !== id) });
      return;
    }
    const next = new Set(picked);
    if (next.has(id)) next.delete(id); else next.add(id);
    updatePromo(promo.id, { modelIds: Array.from(next) });
  };

  const setImage = (id: string, url: string) => {
    const next = { ...(promo.modelImages || {}) };
    if (url) next[id] = url; else delete next[id];
    updatePromo(promo.id, { modelImages: next });
  };

  const featuredCount = allModels ? catalog.length : catalog.filter((m) => picked.has(m.id)).length;

  return (
    <div className="mt-4 pt-4 border-t border-[#2a3142] space-y-3">
      <div>
        <p className="text-white/80 text-xs uppercase tracking-wider">Models in this promo</p>
        <p className="text-white/40 text-[11px] mt-0.5">
          Shows each model with its default image (or a custom one). The configurator opened from this promo only offers these models.
        </p>
      </div>

      <div className="inline-flex bg-[#0f1421] border border-[#2a3142] rounded-lg overflow-hidden text-xs">
        <button type="button" onClick={() => setMode(true)}
          className={`px-3 py-1.5 transition-colors ${allModels ? "bg-[#4f46e5] text-white" : "text-white/50 hover:text-white"}`}>
          All models ({catalog.length}), auto-updates
        </button>
        <button type="button" onClick={() => setMode(false)}
          className={`px-3 py-1.5 transition-colors ${!allModels ? "bg-[#4f46e5] text-white" : "text-white/50 hover:text-white"}`}>
          Choose models
        </button>
      </div>

      {!allModels && featuredCount === 0 && (
        <p className="text-amber-400/80 text-[11px]">No model selected. The promo will fall back to showing all models.</p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {catalog.map((m) => {
          const on = allModels || picked.has(m.id);
          const custom = promo.modelImages?.[m.id];
          const img = custom || m.image;
          return (
            <div key={m.id} className={`rounded-lg border overflow-hidden transition-colors ${on ? "border-[#4f46e5]" : "border-[#2a3142] opacity-60"}`}>
              <button type="button" onClick={() => toggle(m.id)} className="relative block w-full aspect-[4/3] bg-[#0f1421]" aria-pressed={on}>
                {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <span className="text-white/25 text-[11px]">No image</span>}
                <span className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center ${on ? "bg-[#4f46e5]" : "bg-black/50 border border-white/20"}`}>
                  {on && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                </span>
                {custom && <span className="absolute bottom-1.5 left-1.5 text-[9px] bg-black/70 text-white rounded px-1.5 py-0.5">Custom</span>}
              </button>
              <div className="px-2.5 py-2 bg-[#1a1f2e]">
                <p className="text-white text-xs truncate">{m.nameEn}</p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-white/40 text-[10px] truncate">{m.size}</span>
                  <button type="button" onClick={() => setEditing(editing === m.id ? null : m.id)}
                    className="flex items-center gap-1 text-[10px] text-[#818cf8] hover:text-white">
                    <ImageIcon className="w-3 h-3" /> {editing === m.id ? "Close" : "Image"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (() => {
        const m = catalog.find((x) => x.id === editing);
        if (!m) return null;
        const custom = promo.modelImages?.[m.id] || "";
        return (
          <div className="bg-[#0f1421] border border-[#2a3142] rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-white/70 text-xs">Image for <strong>{m.nameEn}</strong></span>
              <button type="button" onClick={() => setImage(m.id, "")} disabled={!custom}
                className="text-[11px] text-red-400 hover:text-red-300 disabled:opacity-30">Use default</button>
            </div>
            {loadingGallery ? (
              <div className="flex items-center gap-2 text-white/40 text-xs py-3"><Loader2 className="w-4 h-4 animate-spin" /> Loading gallery…</div>
            ) : gallery.length === 0 ? (
              <p className="text-white/40 text-xs">No gallery images for this model yet. Paste a URL below.</p>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto p-1">
                {gallery.map((g) => (
                  <button key={g.id} type="button" onClick={() => setImage(m.id, g.url)}
                    className={`relative aspect-square rounded-md overflow-hidden border ${custom === g.url ? "border-[#4f46e5] ring-1 ring-[#4f46e5]" : "border-[#2a3142] hover:border-[#4a5568]"}`}>
                    <img src={g.url} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            <input type="url" value={custom} onChange={(e) => setImage(m.id, e.target.value.trim())} placeholder="or paste an image URL"
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded px-3 py-2 text-white text-xs focus:outline-none focus:border-[#4a5568]" />
          </div>
        );
      })()}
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
  const catalog = useModelCatalog();
  const models = selectPromoModels(promo, catalog);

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
        <PromoCard promo={promo} models={models} lang={lang} onPrimary={() => {}} onClose={() => {}} preview />
      </div>
    </div>
  );
}
