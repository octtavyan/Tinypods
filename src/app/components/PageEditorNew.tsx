import { useState, useEffect } from "react";
import { supabase } from "../utils/supabase/client";
import { publicAnonKey } from "../utils/supabase/info";
import { API_URL } from "../utils/api-url";
import { getSectionsDirect, kvSet, isEdgeFunctionDown, setEdgeFunctionStatus } from "../utils/supabase-direct";
import { uploadFiles } from "../utils/storage-upload";
import { toast } from "sonner@2.0.3";
import { ArrowLeft, Save, Info, RefreshCw, Languages, Sparkles } from "lucide-react";
import { getSection } from "../utils/cms-data";
import { aiStatus, aiTranslate, aiGenerateModel, aiGenerateField, aiTranslateText } from "../utils/ai-content";
import { SimpleGallery } from "./SimpleGallery";
import { FAQEditor } from "./editors/FAQEditor";
import { TermsEditor } from "./editors/TermsEditor";
import { PrivacyEditor } from "./editors/PrivacyEditor";
import { AboutEditor } from "./editors/AboutEditor";
import { ContactEditor } from "./editors/ContactEditor";
import { forceClearCMSCache } from "../utils/cms-data";
import { useModels, type ModelEntry } from "../contexts/ModelsContext";
import { buildDefaultModelSection } from "../utils/model-defaults";
import defaultModel1Image from "figma:asset/0e6775f02343eb14b323a23091f87645c9537fb6.png";
import defaultModel2Image from "figma:asset/e651c5f111798cef874b94da5b87946d161d70a6.png";

// Built-in models fall back to these bundled images on the landing page when no
// custom card image is set. Show them in the editor so the thumbnail isn't blank.
const BUILTIN_CARD_IMAGES: Record<string, string> = {
  "black-star-detail": defaultModel1Image,
  "bunky-detail": defaultModel2Image,
};

interface Section {
  id: string;
  pageId: string;
  sectionName: string;
  content: any;
  content_en?: any;
  content_ro?: any;
}

interface PageEditorProps {
  pageId: string;
  onBack: () => void;
  onViewWebsite: () => void;
}

export function PageEditorNew({ pageId, onBack, onViewWebsite }: PageEditorProps) {
  const [sections, setSections] = useState<Section[]>([]);
  const [editedContent, setEditedContent] = useState<Record<string, any>>({});
  const [editedContentRo, setEditedContentRo] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState<Record<string, boolean>>({});
  const [pageTitle, setPageTitle] = useState('Edit Page Content');
  const [activeLanguage, setActiveLanguage] = useState<'en' | 'ro'>('en');

  // Landing-card settings for model pages live in the models registry.
  // We fold them into this editor so a model page holds ALL its settings.
  const { models, saveModels } = useModels();
  const modelEntry = models.find((m) => m.id === pageId) || null;
  const [cardDraft, setCardDraft] = useState<ModelEntry | null>(null);
  const [cardImageMedia, setCardImageMedia] = useState<any[]>([]);

  useEffect(() => {
    loadSections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, modelEntry?.id]);

  // Seed the landing-card draft when the model for this page becomes available.
  useEffect(() => {
    if (modelEntry) {
      setCardDraft({ ...modelEntry });
      // Show the effective landing thumbnail: custom image if set, otherwise the
      // built-in bundled fallback (so the field isn't blank for Black Star/Bunky).
      const effective = modelEntry.cardImageUrl || BUILTIN_CARD_IMAGES[modelEntry.id] || "";
      setCardImageMedia(
        effective
          ? [{ id: "card-image", url: effective, filename: "card-image", type: "image/*" }]
          : []
      );
    } else {
      setCardDraft(null);
      setCardImageMedia([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelEntry?.id]);

  const updateCard = (patch: Partial<ModelEntry>) =>
    setCardDraft((prev) => (prev ? { ...prev, ...patch } : prev));

  // ── AI: automated translation + content generation ──
  // aiBusy holds the id of whatever action is running: a section id, "card", or "generate".
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  useEffect(() => {
    aiStatus().then(setAiAvailable);
  }, []);

  // Media-ish keys must be copied straight from EN (never "translated").
  const MEDIA_KEYS = new Set([
    "mainImage", "galleryImages", "timelineImage", "tileImage", "media", "image", "images",
  ]);
  const mergePreserveMedia = (en: any, ro: any): any => {
    if (en === null || typeof en !== "object" || Array.isArray(en)) return ro;
    const out: any = { ...(ro && typeof ro === "object" ? ro : {}) };
    for (const k of Object.keys(en)) {
      if (MEDIA_KEYS.has(k)) out[k] = en[k];
      else if (en[k] && typeof en[k] === "object" && !Array.isArray(en[k])) {
        out[k] = mergePreserveMedia(en[k], ro?.[k]);
      }
    }
    return out;
  };

  // A section is "text-heavy" (worth AI help) when its EN content has real prose:
  // a long text value, or a well-known prose field (specs, details, description…).
  const PROSE_KEYS = new Set([
    "specs", "details", "description", "body", "content", "text", "paragraph", "intro", "subtitle",
  ]);
  const isTextHeavySection = (section: Section): boolean => {
    const en = editedContent[section.id] || {};
    for (const [k, v] of Object.entries(en)) {
      if (typeof v === "string") {
        if (PROSE_KEYS.has(k) && v.trim().length > 0) return true;
        if (v.trim().length > 60) return true;
      }
    }
    return false;
  };

  // Translate ONLY one section's EN content into RO. Never touches other sections.
  const handleTranslateSection = async (section: Section) => {
    setAiBusy(section.id);
    try {
      const en = editedContent[section.id] || {};
      const ro = await aiTranslate(en, "ro");
      setEditedContentRo((prev) => ({
        ...prev,
        [section.id]: mergePreserveMedia(en, ro),
      }));
      toast.success(`Translated "${section.sectionName}" EN → RO. Review & Save.`, { duration: 4000 });
    } catch (e: any) {
      toast.error(`Translation failed: ${e?.message || e}`);
    } finally {
      setAiBusy(null);
    }
  };

  // Build a short context string for single-field generation from the section's
  // other text values (so generated copy stays consistent with the page).
  const buildFieldContext = (section: Section, exceptKey: string): string => {
    const en = editedContent[section.id] || {};
    const parts: string[] = [`Page: ${pageTitle}`, `Section: ${section.sectionName}`];
    if (modelEntry) parts.push(`Model: ${modelEntry.nameEn} (${[modelEntry.size, modelEntry.dimensions].filter(Boolean).join(", ")})`);
    for (const [k, v] of Object.entries(en)) {
      if (k === exceptKey || typeof v !== "string" || !v.trim()) continue;
      parts.push(`${k}: ${v.slice(0, 240)}`);
    }
    return parts.join("\n");
  };

  // Generate English content for ONE field, then auto-translate it into Romanian.
  const handleGenerateField = async (section: Section, fieldKey: string, label: string, multiline: boolean) => {
    const busyKey = `gen:${section.id}:${fieldKey}`;
    setAiBusy(busyKey);
    try {
      const current = (editedContent[section.id]?.[fieldKey] as string) || "";
      const text = await aiGenerateField({
        label,
        context: buildFieldContext(section, fieldKey),
        current,
        multiline,
      });
      setEditedContent((prev) => ({ ...prev, [section.id]: { ...prev[section.id], [fieldKey]: text } }));
      // Auto-fill the Romanian side from the freshly generated English.
      try {
        const ro = await aiTranslateText(text, "ro");
        setEditedContentRo((prev) => ({ ...prev, [section.id]: { ...prev[section.id], [fieldKey]: ro } }));
      } catch { /* translation is best-effort */ }
      toast.success(`Generated "${label}" (EN + RO). Review & Save.`, { duration: 4000 });
    } catch (e: any) {
      toast.error(`Generate failed: ${e?.message || e}`);
    } finally {
      setAiBusy(null);
    }
  };

  // Translate ONE field's English value into Romanian.
  const handleTranslateField = async (section: Section, fieldKey: string) => {
    const busyKey = `tr:${section.id}:${fieldKey}`;
    setAiBusy(busyKey);
    try {
      const en = (editedContent[section.id]?.[fieldKey] as string) || "";
      const ro = await aiTranslateText(en, "ro");
      setEditedContentRo((prev) => ({ ...prev, [section.id]: { ...prev[section.id], [fieldKey]: ro } }));
      toast.success("Translated to Romanian. Review & Save.", { duration: 3000 });
    } catch (e: any) {
      toast.error(`Translation failed: ${e?.message || e}`);
    } finally {
      setAiBusy(null);
    }
  };

  const handleGenerateFromModels = async () => {
    if (!cardDraft) return;
    setAiBusy("generate");
    try {
      // Gather up to 3 OTHER models' "Model Details" content as style references.
      const others = models.filter((m) => m.id !== cardDraft.id).slice(0, 3);
      const references: any[] = [];
      for (const m of others) {
        try {
          const sec: any = await getSection(m.id, "Model Details");
          const content = sec?.content_en || sec?.content;
          if (content) references.push({ name: m.nameEn, size: m.size, content });
        } catch { /* skip */ }
      }
      if (references.length === 0) {
        toast.error("No existing model content found to learn from");
        setAiBusy(null);
        return;
      }

      const gen = await aiGenerateModel({
        name: cardDraft.nameEn,
        brief: cardDraft.descriptionEn,
        size: cardDraft.size,
        dimensions: cardDraft.dimensions,
        references,
      });

      const md = sections.find((s) => s.sectionName === "Model Details");
      if (md && gen?.en) {
        setEditedContent((prev) => ({ ...prev, [md.id]: { ...(prev[md.id] || {}), ...gen.en } }));
        setEditedContentRo((prev) => ({ ...prev, [md.id]: { ...(prev[md.id] || {}), ...gen.ro } }));
      }
      if (gen?.card) {
        updateCard({
          size: gen.card.size || cardDraft.size,
          dimensions: gen.card.dimensions || cardDraft.dimensions,
          descriptionEn: gen.card.descriptionEn || cardDraft.descriptionEn,
          descriptionRo: gen.card.descriptionRo || cardDraft.descriptionRo,
        });
      }
      toast.success("Content generated from existing models. Review & Save.", { duration: 5000 });
    } catch (e: any) {
      toast.error(`Generation failed: ${e?.message || e}`);
    } finally {
      setAiBusy(null);
    }
  };

  // Auto-resize all textareas after content loads
  useEffect(() => {
    const resizeAllTextareas = () => {
      const textareas = document.querySelectorAll('textarea');
      textareas.forEach((textarea) => {
        textarea.style.height = 'auto';
        textarea.style.height = textarea.scrollHeight + 'px';
      });
    };

    // Resize after a short delay to ensure content is rendered
    const timeoutId = setTimeout(resizeAllTextareas, 100);
    return () => clearTimeout(timeoutId);
  }, [editedContent, editedContentRo]);

  const loadSections = async () => {
    try {
      const pageTitles: Record<string, string> = {
        'landing-page': 'Landing Page',
        'black-star-detail': 'Black Star Detail',
        'bunky-detail': 'Bunky Detail',
        'faq-page': 'FAQ Page',
        'about-page': 'About Page',
        'contact-page': 'Contact Page',
        'terms-page': 'Terms & Conditions',
        'privacy-page': 'Privacy Policy'
      };
      setPageTitle(pageTitles[pageId] || modelEntry?.nameEn || 'Edit Page');
      
      let loadedSections: Section[] = [];
      let loadedFromEdge = false;
      
      // Try Edge Function first (skip if known to be down)
      if (!isEdgeFunctionDown()) {
        try {
          const response = await fetch(
            `${API_URL}/pages/${pageId}/sections`,
            {
              headers: {
                Authorization: `Bearer ${publicAnonKey}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();
            loadedSections = data.sections || [];
            loadedFromEdge = true;
            setEdgeFunctionStatus(true);
          } else {
            setEdgeFunctionStatus(false);
          }
        } catch (fetchErr) {
          setEdgeFunctionStatus(false);
        }
      }
      
      // Fallback: Direct DB query
      if (!loadedFromEdge) {
        const dbSections = await getSectionsDirect(pageId);
        loadedSections = dbSections.map((s: any) => ({
          id: s.id || s._key || `${pageId}:${s.sectionName?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
          pageId: s.pageId || pageId,
          sectionName: s.sectionName || 'Unknown',
          content: s.content || {},
          content_en: s.content_en,
          content_ro: s.content_ro,
        }));
      }

      // Model pages must always expose the full "Model Details" section. If it's
      // missing (e.g. a freshly created model), inject a complete default so the
      // whole editor renders; Save then persists it to the database.
      if (modelEntry && !loadedSections.some((s) => s.sectionName === "Model Details")) {
        const { record } = buildDefaultModelSection(modelEntry);
        loadedSections.push(record as Section);
      }

      if (loadedSections.length === 0) {
        toast.error("No sections found for this page");
        return;
      }
      
      // Deduplicate sections by sectionName (keep last occurrence which is most recent)
      const seen = new Map<string, number>();
      loadedSections.forEach((s, i) => seen.set(s.sectionName, i));
      loadedSections = loadedSections.filter((_, i) => [...seen.values()].includes(i));
      
      setSections(loadedSections);

      // Sort landing page sections to match frontend rendering order
      if (pageId === 'landing-page') {
        const landingPageOrder: Record<string, number> = {
          'Hero Section': 1,
          'Models Section': 2,
          'Move In 8 Weeks Section': 3,
          'Radical Efficiency Section': 4,
          'Clean Modern Perfect Section': 5,
          'Metal Structure Section': 6,
          'Air Quality Section': 7,
          'Secure & Intelligent Section': 8,
          'Sound Insulation Section': 9,
          'Architecture Section': 10,
          'Discover Section': 11,
          'Footer Section': 12,
        };
        loadedSections.sort((a, b) => {
          const orderA = landingPageOrder[a.sectionName] ?? 99;
          const orderB = landingPageOrder[b.sectionName] ?? 99;
          return orderA - orderB;
        });
        setSections([...loadedSections]);
      }

      const initialContent: Record<string, any> = {};
      const initialContentRo: Record<string, any> = {};
      loadedSections.forEach(section => {
        initialContent[section.id] = section.content_en || section.content || {};
        initialContentRo[section.id] = section.content_ro || {};
        
        // Debug: log what we loaded for Models Section
        if (section.sectionName === "Models Section") {
          const en = initialContent[section.id];
          console.log("[LOAD DEBUG] Models Section id:", section.id);
          console.log("[LOAD DEBUG] Models Section has content_en?", !!section.content_en);
          console.log("[LOAD DEBUG] Models Section has content?", !!section.content);
          console.log("[LOAD DEBUG] Models Section model1.image:", JSON.stringify(en?.model1?.image));
          console.log("[LOAD DEBUG] Models Section model2.image:", JSON.stringify(en?.model2?.image));
          console.log("[LOAD DEBUG] Models Section model1 keys:", Object.keys(en?.model1 || {}));
          console.log("[LOAD DEBUG] Models Section full EN:", JSON.stringify(en, null, 2));
        }
      });
      setEditedContent(initialContent);
      setEditedContentRo(initialContentRo);
    } catch (err) {
      console.error('❌ Failed to load sections:', err);
      toast.error("Failed to load sections");
    } finally {
      setLoading(false);
    }
  };

  const updateSectionContent = (sectionId: string, field: string, value: any) => {
    if (activeLanguage === 'en') {
      setEditedContent(prev => ({
        ...prev,
        [sectionId]: {
          ...prev[sectionId],
          [field]: value
        }
      }));
    } else {
      setEditedContentRo(prev => ({
        ...prev,
        [sectionId]: {
          ...prev[sectionId],
          [field]: value
        }
      }));
    }
  };

  const handleMediaUpload = async (sectionId: string, field: string, files: File[]) => {
    if (!files || files.length === 0) return;

    setUploadingMedia(prev => ({ ...prev, [`${sectionId}:${field}`]: true }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Not authenticated");
        return;
      }

      const uploadedFiles = await uploadFiles(files);
      
      const currentContent = activeLanguage === 'en' ? editedContent : editedContentRo;
      const currentMedia = currentContent[sectionId]?.[field] || [];
      updateSectionContent(sectionId, field, [...currentMedia, ...uploadedFiles]);
      toast.success(`Uploaded ${uploadedFiles.length} file(s)`);
    } catch (error) {
      toast.error('Failed to upload files');
    } finally {
      setUploadingMedia(prev => ({ ...prev, [`${sectionId}:${field}`]: false }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Not authenticated");
        return;
      }

      let savedCount = 0;
      let failedCount = 0;

      for (const section of sections) {
        const contentEnToSave = editedContent[section.id];
        const contentRoToSave = editedContentRo[section.id];
        
        // Debug: log what we're saving for Models Section
        if (section.sectionName === "Models Section") {
          console.log("[SAVE DEBUG] Models Section content_en:", JSON.stringify({
            model1_image: contentEnToSave?.model1?.image,
            model2_image: contentEnToSave?.model2?.image,
            model1_keys: Object.keys(contentEnToSave?.model1 || {}),
            model2_keys: Object.keys(contentEnToSave?.model2 || {}),
          }, null, 2));
          console.log("[SAVE DEBUG] Models Section content_ro:", JSON.stringify({
            model1_image: contentRoToSave?.model1?.image,
            model2_image: contentRoToSave?.model2?.image,
          }, null, 2));
        }
        
        let saved = false;
        
        // Try Edge Function first (skip if known to be down)
        if (!isEdgeFunctionDown()) {
          try {
            const response = await fetch(
              `${API_URL}/pages/${pageId}/sections/${encodeURIComponent(section.sectionName)}`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                  content: contentEnToSave,
                  content_ro: contentRoToSave
                }),
              }
            );

            if (response.ok) {
              saved = true;
              setEdgeFunctionStatus(true);
            } else {
              setEdgeFunctionStatus(false);
              // Debug: log PUT failure
              if (section.sectionName === "Models Section") {
                const errorText = await response.text().catch(() => "");
                console.log("[SAVE DEBUG] Models Section PUT failed:", response.status, errorText);
              }
            }
          } catch (fetchErr) {
            setEdgeFunctionStatus(false);
            if (section.sectionName === "Models Section") {
              console.log("[SAVE DEBUG] Models Section PUT error:", fetchErr);
            }
          }
        }
        
        // Fallback: Direct DB write
        if (!saved) {
          try {
            const sectionKey = `section:${pageId}:${section.sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
            const sectionData = {
              id: section.id,
              pageId: pageId,
              sectionName: section.sectionName,
              content: contentEnToSave,
              content_en: contentEnToSave,
              content_ro: contentRoToSave,
            };
            const success = await kvSet(sectionKey, sectionData);
            if (success) {
              saved = true;
            }
          } catch (dbErr) {
            // Direct DB save failed
          }
        }
        
        if (saved) {
          savedCount++;
        } else {
          failedCount++;
        }
      }

      // Persist landing-card settings (model pages only) to the registry.
      if (cardDraft) {
        try {
          const shownUrl = cardImageMedia[0]?.url || "";
          // If the shown image is just the built-in fallback, keep cardImageUrl
          // empty so the fallback behavior is preserved.
          const isBuiltinFallback = shownUrl === BUILTIN_CARD_IMAGES[cardDraft.id];
          const updated: ModelEntry = {
            ...cardDraft,
            cardImageUrl: isBuiltinFallback ? "" : shownUrl,
          };
          const ok = await saveModels(models.map((m) => (m.id === updated.id ? updated : m)));
          if (ok) savedCount++;
          else failedCount++;
        } catch {
          failedCount++;
        }
      }

      // Update global cache version to force all users to refresh
      const versionSaved = await kvSet("content:version", Date.now().toString());
      
      // Try Edge Function cache bump (best effort)
      if (!isEdgeFunctionDown()) {
        try {
          await fetch(`${API_URL}/cache/version`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ version: Date.now().toString() }),
          });
        } catch (e) { /* Edge Function unavailable */ }
      }
      
      // Clear local in-memory + localStorage cache so admin sees fresh content immediately
      forceClearCMSCache();

      if (failedCount === 0) {
        toast.success(`✅ All ${savedCount} sections saved! Cache cleared.`, {
          duration: 4000,
        });
      } else if (savedCount > 0) {
        toast.warning(`Saved ${savedCount} sections, ${failedCount} failed. Check console for details.`);
      } else {
        toast.error("Failed to save changes. Check browser console (F12) for errors.");
      }
    } catch (err) {
      console.error('❌ Save error:', err);
      toast.error("Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const renderField = (section: Section, fieldKey: string, fieldLabel: string, type: 'text' | 'textarea' | 'media' | 'price' = 'text') => {
    const contentEN = editedContent[section.id] || {};
    const contentRO = editedContentRo[section.id] || {};
    const valueEN = contentEN?.[fieldKey] || '';
    const valueRO = contentRO?.[fieldKey] || '';

    // Create friendly labels for specific fields
    const getFriendlyLabel = (key: string): string => {
      const labelMap: Record<string, string> = {
        'name': 'Model Name',
        'baseStructurePriceVat': 'Base Structure Price (VAT included)',
        'turnkeyPriceVat': 'Turnkey Price (gross, VAT included, e.g. €28,000)',
        'baseStructurePrice': 'Base Structure Price (No VAT)',
        'turnkeyPrice': 'Turnkey Price (No VAT)',
        'specs': 'Specifications',
        'mainImage': 'Main Image',
        'galleryImages': 'Gallery Images',
        'media': 'Media Gallery',
        'tileImage': 'Landing Page Tile Image',
      };
      return labelMap[key] || key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');
    };

    const displayLabel = getFriendlyLabel(fieldKey);

    // ── Per-field AI: generate English, auto-translate to Romanian ──
    const isMultiline = type === 'textarea';
    const genBusy = aiBusy === `gen:${section.id}:${fieldKey}`;
    const trBusy = aiBusy === `tr:${section.id}:${fieldKey}`;
    const aiHint = aiAvailable ? undefined : "Requires ANTHROPIC_API_KEY — add the key and redeploy the edge function";
    const enHeader = (
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-blue-400">EN</span>
        <button
          type="button"
          onClick={() => handleGenerateField(section, fieldKey, displayLabel, isMultiline)}
          disabled={aiBusy !== null}
          title={aiHint || "Generate this field in English, then auto-translate to Romanian"}
          className="flex items-center gap-1 px-2 py-0.5 bg-[#4f46e5]/20 hover:bg-[#4f46e5]/40 disabled:opacity-40 rounded text-[#a5b4fc] text-[11px] transition-colors"
        >
          <Sparkles className="w-3 h-3" />
          {genBusy ? "Generating…" : "AI generate"}
        </button>
      </div>
    );
    const roHeader = (
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-green-400">RO</span>
        <button
          type="button"
          onClick={() => handleTranslateField(section, fieldKey)}
          disabled={aiBusy !== null}
          title={aiHint || "Translate the English value into Romanian"}
          className="flex items-center gap-1 px-2 py-0.5 bg-white/10 hover:bg-white/20 disabled:opacity-40 rounded text-white/80 text-[11px] transition-colors"
        >
          <Languages className="w-3 h-3" />
          {trBusy ? "Translating…" : "Translate"}
        </button>
      </div>
    );

    // Price fields - single input for both languages
    if (type === 'price') {
      return (
        <div className="space-y-3">
          <label className="text-xs text-white/60 uppercase tracking-wider">{displayLabel}</label>
          <input
            type="text"
            value={valueEN}
            onChange={(e) => {
              const newValue = e.target.value;
              // Update both EN and RO with the same price value
              setEditedContent(prev => ({
                ...prev,
                [section.id]: { ...prev[section.id], [fieldKey]: newValue }
              }));
              setEditedContentRo(prev => ({
                ...prev,
                [section.id]: { ...prev[section.id], [fieldKey]: newValue }
              }));
            }}
            className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
            placeholder="e.g., €20,000"
          />
        </div>
      );
    }

    if (type === 'media') {
      return (
        <div className="space-y-3">
          <label className="text-xs text-white/60 uppercase tracking-wider">{displayLabel}</label>
          <div className="grid grid-cols-1 gap-4">
            {/* Media is shared across languages - only show once */}
            <SimpleGallery
              label=""
              value={Array.isArray(valueEN) ? valueEN : []}
              onChange={(newImages) => {
                // Save to EN (primary) - getLocalizedContent pulls shared media from EN
                setEditedContent(prev => ({
                  ...prev,
                  [section.id]: { ...prev[section.id], [fieldKey]: newImages }
                }));
                // Also save to RO for consistency
                setEditedContentRo(prev => ({
                  ...prev,
                  [section.id]: { ...prev[section.id], [fieldKey]: newImages }
                }));
              }}
            />
          </div>
        </div>
      );
    }

    if (type === 'textarea') {
      return (
        <div className="space-y-3">
          <label className="text-xs text-white/60 uppercase tracking-wider">{displayLabel}</label>
          <div className="grid grid-cols-2 gap-4">
            {/* EN Field */}
            <div className="space-y-2">
              {enHeader}
              <textarea
                value={valueEN}
                onChange={(e) => {
                  setEditedContent(prev => ({
                    ...prev,
                    [section.id]: { ...prev[section.id], [fieldKey]: e.target.value }
                  }));
                  // Auto-resize
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
                onInput={(e) => {
                  // Auto-resize on input
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = target.scrollHeight + 'px';
                }}
                className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors resize-none overflow-hidden"
                rows={8}
                placeholder={`Enter ${displayLabel.toLowerCase()}...`}
                style={{ minHeight: '200px' }}
              />
            </div>
            {/* RO Field */}
            <div className="space-y-2">
              {roHeader}
              <textarea
                value={valueRO}
                onChange={(e) => {
                  setEditedContentRo(prev => ({
                    ...prev,
                    [section.id]: { ...prev[section.id], [fieldKey]: e.target.value }
                  }));
                  // Auto-resize
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
                onInput={(e) => {
                  // Auto-resize on input
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = target.scrollHeight + 'px';
                }}
                className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors resize-none overflow-hidden"
                rows={8}
                placeholder={`Introduceți ${displayLabel.toLowerCase()}...`}
                style={{ minHeight: '200px' }}
              />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <label className="text-xs text-white/60 uppercase tracking-wider">{displayLabel}</label>
        <div className="grid grid-cols-2 gap-4">
          {/* EN Field */}
          <div className="space-y-2">
            <div className="text-xs text-blue-400">EN</div>
            <input
              type="text"
              value={valueEN}
              onChange={(e) => setEditedContent(prev => ({
                ...prev,
                [section.id]: { ...prev[section.id], [fieldKey]: e.target.value }
              }))}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder={`Enter ${displayLabel.toLowerCase()}...`}
            />
          </div>
          {/* RO Field */}
          <div className="space-y-2">
            <div className="text-xs text-green-400">RO</div>
            <input
              type="text"
              value={valueRO}
              onChange={(e) => setEditedContentRo(prev => ({
                ...prev,
                [section.id]: { ...prev[section.id], [fieldKey]: e.target.value }
              }))}
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
              placeholder={`Introduceți ${displayLabel.toLowerCase()}...`}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderSection = (section: Section) => {
    const contentEN = editedContent[section.id] || {};
    const contentRO = editedContentRo[section.id] || {};
    // Plain language labels for the bespoke landing-page editors below (the AI-enabled headers live in renderField).
    const enHeader = <span className="text-xs text-blue-400">EN</span>;
    const roHeader = <span className="text-xs text-green-400">RO</span>;

    // Special editors for FAQ, Terms, Privacy, About
    if (section.sectionName === "FAQ Section" || pageId === "faq-page") {
      return (
        <FAQEditor
          content={contentEN}
          contentRo={contentRO}
          onContentChange={(field, value) => {
            setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [field]: value } }));
          }}
          onContentRoChange={(field, value) => {
            setEditedContentRo(prev => ({ ...prev, [section.id]: { ...prev[section.id], [field]: value } }));
          }}
        />
      );
    }

    if (section.sectionName === "Terms Section" || pageId === "terms-page") {
      return <TermsEditor content={contentEN} contentRo={contentRO} onContentChange={(f, v) => setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))} onContentRoChange={(f, v) => setEditedContentRo(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))} />;
    }

    if (section.sectionName === "Privacy Section" || pageId === "privacy-page") {
      return <PrivacyEditor content={contentEN} contentRo={contentRO} onContentChange={(f, v) => setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))} onContentRoChange={(f, v) => setEditedContentRo(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))} />;
    }

    if (section.sectionName === "About Section" || pageId === "about-page") {
      return <AboutEditor 
        content={contentEN} 
        contentRo={contentRO} 
        onContentChange={(f, v) => setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))} 
        onContentRoChange={(f, v) => setEditedContentRo(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))}
        onMediaUpload={(field, files) => handleMediaUpload(section.id, field, files)}
        uploadingMedia={Object.fromEntries(
          Object.entries(uploadingMedia)
            .filter(([key]) => key.startsWith(`${section.id}:`))
            .map(([key, value]) => [key.replace(`${section.id}:`, ''), value])
        )}
      />;
    }

    if (section.sectionName === "Contact Section" || pageId === "contact-page") {
      return <ContactEditor 
        content={contentEN} 
        contentRo={contentRO} 
        onContentChange={(f, v) => setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))} 
        onContentRoChange={(f, v) => setEditedContentRo(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }))}
      />;
    }

    // ── Hero Section ─────────────────────────────────────────
    if (section.sectionName === "Hero Section") {
      const updateEN = (f: string, v: any) => setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }));
      const updateRO = (f: string, v: any) => setEditedContentRo(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }));
      return (
        <div className="space-y-6">
          {/* Heading - Bilingual */}
          <div className="space-y-3">
            <label className="text-xs text-white/60 uppercase tracking-wider">Heading</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                {enHeader}
                <input type="text" value={contentEN.heading || ""} onChange={(e) => updateEN("heading", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors" />
              </div>
              <div className="space-y-1">
                {roHeader}
                <input type="text" value={contentRO.heading || ""} onChange={(e) => updateRO("heading", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors" />
              </div>
            </div>
          </div>
          {/* Subheading - Bilingual */}
          <div className="space-y-3">
            <label className="text-xs text-white/60 uppercase tracking-wider">Subheading</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                {enHeader}
                <input type="text" value={contentEN.subheading || ""} onChange={(e) => updateEN("subheading", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors" />
              </div>
              <div className="space-y-1">
                {roHeader}
                <input type="text" value={contentRO.subheading || ""} onChange={(e) => updateRO("subheading", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors" />
              </div>
            </div>
          </div>
          {/* Hero Background Gallery */}
          <div className="space-y-3">
            <label className="text-xs text-white/60 uppercase tracking-wider">Hero Background Images</label>
            <p className="text-xs text-white/40">These images rotate as the hero background slideshow. Upload high-quality wide images (1920px+ recommended).</p>
            <SimpleGallery
              label=""
              value={Array.isArray(contentEN.media) ? contentEN.media : []}
              onChange={(newMedia) => {
                // Media is shared across languages
                updateEN("media", newMedia);
                updateRO("media", newMedia);
              }}
            />
          </div>
        </div>
      );
    }

    // ── Models Section ───────────────────────────────────────
    if (section.sectionName === "Models Section") {
      const updateEN = (f: string, v: any) => setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }));
      const updateRO = (f: string, v: any) => setEditedContentRo(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }));
      const updateNestedEN = (parent: string, field: string, val: any) => {
        setEditedContent(prev => ({
          ...prev,
          [section.id]: {
            ...prev[section.id],
            [parent]: { ...prev[section.id]?.[parent], [field]: val }
          }
        }));
      };
      const updateNestedRO = (parent: string, field: string, val: any) => {
        setEditedContentRo(prev => ({
          ...prev,
          [section.id]: {
            ...prev[section.id],
            [parent]: { ...prev[section.id]?.[parent], [field]: val }
          }
        }));
      };

      const renderModelEditor = (modelKey: string, label: string) => {
        const modelEN = contentEN[modelKey] || {};
        const modelRO = contentRO[modelKey] || {};
        return (
          <div className="bg-[#111827] border border-[#1e293b] rounded-lg p-5 space-y-5">
            <h3 className="text-sm text-white/80 uppercase tracking-wider flex items-center gap-2">
              <div className="w-1 h-5 bg-blue-500 rounded-full" />
              {label}
            </h3>
            {/* Tile Image - hardcoded, no upload needed */}
            {/* Name */}
            <div className="space-y-2">
              <label className="text-xs text-white/60 uppercase tracking-wider">Name</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  {enHeader}
                  <input type="text" value={modelEN.name || ""} onChange={(e) => updateNestedEN(modelKey, "name", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                </div>
                <div className="space-y-1">
                  {roHeader}
                  <input type="text" value={modelRO.name || ""} onChange={(e) => updateNestedRO(modelKey, "name", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                </div>
              </div>
            </div>
            {/* Size */}
            <div className="space-y-2">
              <label className="text-xs text-white/60 uppercase tracking-wider">Size</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  {enHeader}
                  <input type="text" value={modelEN.size || ""} onChange={(e) => updateNestedEN(modelKey, "size", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                </div>
                <div className="space-y-1">
                  {roHeader}
                  <input type="text" value={modelRO.size || ""} onChange={(e) => updateNestedRO(modelKey, "size", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                </div>
              </div>
            </div>
            {/* Dimensions */}
            <div className="space-y-2">
              <label className="text-xs text-white/60 uppercase tracking-wider">Dimensions</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  {enHeader}
                  <input type="text" value={modelEN.dimensions || ""} onChange={(e) => updateNestedEN(modelKey, "dimensions", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                </div>
                <div className="space-y-1">
                  {roHeader}
                  <input type="text" value={modelRO.dimensions || ""} onChange={(e) => updateNestedRO(modelKey, "dimensions", e.target.value)} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]" />
                </div>
              </div>
            </div>
            {/* Description */}
            <div className="space-y-2">
              <label className="text-xs text-white/60 uppercase tracking-wider">Description</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  {enHeader}
                  <textarea value={modelEN.description || ""} onChange={(e) => updateNestedEN(modelKey, "description", e.target.value)} rows={3} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] resize-none" />
                </div>
                <div className="space-y-1">
                  {roHeader}
                  <textarea value={modelRO.description || ""} onChange={(e) => updateNestedRO(modelKey, "description", e.target.value)} rows={3} className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] resize-none" />
                </div>
              </div>
            </div>
          </div>
        );
      };

      return (
        <div className="space-y-6">
          {renderModelEditor("model1", "Model 1 — Black Star")}
          {renderModelEditor("model2", "Model 2 — Bunkie")}
        </div>
      );
    }

    // Define priority order for fields (prices first, then name, then media, then rest)
    const fieldPriority: Record<string, number> = {
      'baseStructurePriceVat': 1,
      'turnkeyPriceVat': 2,
      'name': 3,
      'tileImage': 4,
      'galleryImages': 5,
      'specs': 6,
    };

    // Sort keys by priority
    const sortedKeys = Object.keys(contentEN || {}).sort((a, b) => {
      const priorityA = fieldPriority[a] || 100;
      const priorityB = fieldPriority[b] || 100;
      return priorityA - priorityB;
    });

    // Generic field renderer - check EN content for field types
    return (
      <div className="space-y-6">
        {/* Publication approval for detailed spec, prices and inclusions */}
        {(contentEN.baseStructurePriceVat !== undefined || contentEN.specs !== undefined) && (() => {
          const setF = (f: string, v: any) => setEditedContent(prev => ({ ...prev, [section.id]: { ...prev[section.id], [f]: v } }));
          const inputCls = "w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]";
          const itemsToText = (v: any) => (Array.isArray(v) ? v.join("\n") : "");
          const textToItems = (t: string) => t.split("\n");
          return (
            <div className="bg-[#3b2f12]/30 border border-[#f59e0b]/40 rounded-lg p-4 space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1 w-4 h-4" checked={!!contentEN.specApproved} onChange={(e) => setF("specApproved", e.target.checked)} />
                <span>
                  <span className="block text-sm text-white">Publish detailed specification, prices and inclusions (master switch)</span>
                  <span className="block text-xs text-white/50 mt-1">
                    While off, the whole public page shows only verified dimensions and "Request a quote": no technical detail text, equipment, prices, VAT notes or inclusion lists anywhere.
                    Statements about warranty periods, wood comparisons and fire/pest/moisture resistance are never published.
                  </span>
                </span>
              </label>

              <div className={`space-y-4 ${contentEN.specApproved ? "" : "opacity-50"}`}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1 w-4 h-4" checked={!!contentEN.technicalSpecApproved} onChange={(e) => setF("technicalSpecApproved", e.target.checked)} />
                  <span>
                    <span className="block text-sm text-white">Publish the free-text "Specifications" and "Details" blocks below</span>
                    <span className="block text-xs text-white/50 mt-1">
                      Tick only after every line in those two text fields (insulation thickness, equipment, brands, windows) has been checked and approved. Until then the public
                      page shows only the verified size and neutral material information.
                    </span>
                  </span>
                </label>
                <div className="space-y-1">
                  <label className="text-[10px] text-white/50 uppercase tracking-wider">VAT treatment of the prices below (required)</label>
                  <select className={inputCls} value={contentEN.vatTreatment || ""} onChange={(e) => setF("vatTreatment", e.target.value)}>
                    <option value="">Not approved (prices will not be shown)</option>
                    <option value="included">VAT included</option>
                    <option value="excluded">VAT excluded</option>
                  </select>
                </div>
                <div className="border border-white/10 rounded-lg p-3 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4" checked={!!contentEN.turnkeyPriceApproved} onChange={(e) => setF("turnkeyPriceApproved", e.target.checked)} />
                    <span className="text-sm text-white">Turnkey price and inclusions approved for publication</span>
                  </label>
                  <p className="text-xs text-white/40">
                    Turnkey is the only public configuration. Enter the GROSS customer price (VAT included) in "Pricing Configuration" below. It is shown only if the price,
                    the VAT treatment and at least one included item are all filled in; otherwise the page shows "Request a quote". Base-structure data is never published.
                  </p>
                  <div className="space-y-1">
                    <label className="text-[10px] text-white/50 uppercase tracking-wider">VAT rate % (reference, e.g. 21)</label>
                    <input type="number" min={0} max={100} step="0.1" className={inputCls} value={contentEN.vatRate ?? ""} onChange={(e) => setF("vatRate", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-white/50 uppercase tracking-wider">Turnkey included items (one per line, owner-confirmed)</label>
                    <textarea rows={6} className={inputCls} value={itemsToText(contentEN.turnkeyItems)} onChange={(e) => setF("turnkeyItems", textToItems(e.target.value))} />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-white/50 uppercase tracking-wider">Transport, crane/placement, site works and utility connections statement (optional, only if approved)</label>
                  <textarea rows={3} className={inputCls} value={contentEN.scopeNote || ""} onChange={(e) => setF("scopeNote", e.target.value)} />
                </div>
              </div>
            </div>
          );
        })()}

        {/* Price Fields Section - Highlighted */}
        {(contentEN.baseStructurePriceVat !== undefined || contentEN.turnkeyPriceVat !== undefined) && (
          <div className="bg-[#1e3a5f]/20 border border-[#2563eb]/40 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-6 bg-[#4f46e5] rounded-full"></div>
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Pricing Configuration</h3>
            </div>
            <div className="space-y-4">
              {/* Base structure is no longer published: only the Turnkey configuration is shown publicly. */}
              {contentEN.turnkeyPriceVat !== undefined && renderField(section, 'turnkeyPriceVat', 'turnkeyPriceVat', 'price')}
            </div>
            <p className="text-xs text-white/40 mt-3 italic">
              ⚠️ These prices are used throughout the system: detail pages, contact modal, and lead forms.
            </p>
          </div>
        )}

        {/* Other Fields */}
        <div className="space-y-4">
          {sortedKeys.map(key => {
            // Skip price fields (already rendered above)
            if (key === 'baseStructurePriceVat' || key === 'turnkeyPriceVat') {
              return null;
            }

            // Skip deprecated price fields without VAT
            if (key === 'baseStructurePrice' || key === 'turnkeyPrice') {
              return null;
            }

            if (['specApproved','technicalSpecApproved','vatTreatment','basePriceApproved','turnkeyPriceApproved','vatRate','scopeNote'].includes(key)) return null;

            // Skip mainImage (deprecated - gallery images are used instead)
            if (key === 'mainImage') {
              return null;
            }

            // Skip tileImage on detail pages (managed in Landing Page → Models Section)
            if (key === 'tileImage') {
              return null;
            }

            // Skip other deprecated/old price-related fields
            if (
              key === 'priceVat' || 
              key === 'price_vat' || 
              key === 'turnkeyItems' ||
              key === 'turnkey_items' ||
              key === 'baseStructureItems' ||
              key === 'base_structure_items' ||
              key === 'price' ||  // Hide "price" field (no VAT)
              key === 'Price' ||  // Hide "Price" field (capitalized)
              key.toLowerCase() === 'price' ||  // Hide any case variation of "price"
              key.toLowerCase().includes('pricevat') ||
              key.toLowerCase().includes('price_vat') ||
              key.toLowerCase().includes('novat') ||
              key.toLowerCase().includes('no_vat')
            ) {
              return null;
            }

            const value = contentEN[key];
            
            // Check if it's an array (media gallery)
            if (Array.isArray(value)) {
              return <div key={key}>{renderField(section, key, key, 'media')}</div>;
            }
            
            // Check if it's a media field by name
            if (key === 'media' || key === 'image' || key.includes('Image') || key.includes('image')) {
              return <div key={key}>{renderField(section, key, key, 'media')}</div>;
            }
            
            // Long text = textarea
            if (typeof value === 'string' && value.length > 100) {
              return <div key={key}>{renderField(section, key, key, 'textarea')}</div>;
            }
            
            // Short text = input
            if (typeof value === 'string') {
              return <div key={key}>{renderField(section, key, key, 'text')}</div>;
            }
            
            return null;
          })}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0e1a]">
      {/* Header */}
      <div className="border-b border-[#1a1f2e] bg-[#0f1419]">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
            <h1 className="text-xl font-semibold text-white">{pageTitle}</h1>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || aiBusy !== null}
            className="flex items-center gap-2 px-6 py-2 bg-[#4f46e5] hover:bg-[#4338ca] disabled:bg-[#4f46e5]/50 rounded-lg text-white text-sm font-medium transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save All Changes'}
          </button>
        </div>
      </div>

      {/* Side-by-side Bilingual Editor Notice */}
      <div className="max-w-[1400px] mx-auto px-6 py-4">
        <div className="bg-[#1e3a5f]/30 border border-[#2563eb]/30 rounded-lg p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-[#60a5fa] flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-white/90 leading-relaxed">
              <strong>Side-by-side Bilingual Editor (SSBEE)</strong>
            </p>
            <p className="text-xs text-white/60 mt-1">
              Edit content in both English (EN) and Romanian (RO) at the same time. Fields are displayed side-by-side for easy translation. Both language versions are saved together when you click "Save All Changes".
            </p>
          </div>
        </div>
      </div>

      {/* Content Sections */}
      <div className="max-w-[1400px] mx-auto px-6 pb-12 space-y-6">
        {/* Landing Card — model pages only. Controls the menu label + landing thumbnail. */}
        {cardDraft && (
          <div className="bg-[#0f1419] border border-[#4f46e5]/40 rounded-lg p-6">
            <div className="flex items-center justify-between gap-3 mb-1 flex-wrap">
              <h2 className="text-lg font-semibold text-white">Landing Card &amp; Menu</h2>
              <label className="flex items-center gap-2 text-sm text-white/70 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={cardDraft.enabled}
                  onChange={(e) => updateCard({ enabled: e.target.checked })}
                  className="w-4 h-4 accent-[#4f46e5]"
                />
                Visible in menu &amp; landing page
              </label>
            </div>
            <p className="text-xs text-white/50 mb-4">
              These control how this model appears in the header "Models" dropdown and its thumbnail
              card on the landing page. URL slug: <code className="text-[#818cf8]">/model/{cardDraft.slug}</code>
              {cardDraft.builtin && <span className="ml-2 text-[10px] uppercase tracking-wide bg-white/10 px-1.5 py-0.5 rounded">built-in</span>}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-xs text-white/60 uppercase tracking-wider">Name (EN)</label>
                <input
                  type="text"
                  value={cardDraft.nameEn}
                  onChange={(e) => updateCard({ nameEn: e.target.value })}
                  className="mt-2 w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                />
              </div>
              <div>
                <label className="text-xs text-white/60 uppercase tracking-wider">Name (RO)</label>
                <input
                  type="text"
                  value={cardDraft.nameRo}
                  onChange={(e) => updateCard({ nameRo: e.target.value })}
                  className="mt-2 w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                />
              </div>
              <div>
                <label className="text-xs text-white/60 uppercase tracking-wider">Size</label>
                <input
                  type="text"
                  value={cardDraft.size}
                  onChange={(e) => updateCard({ size: e.target.value })}
                  placeholder="e.g. 32 sqm"
                  className="mt-2 w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                />
              </div>
              <div>
                <label className="text-xs text-white/60 uppercase tracking-wider">Dimensions</label>
                <input
                  type="text"
                  value={cardDraft.dimensions}
                  onChange={(e) => updateCard({ dimensions: e.target.value })}
                  placeholder="e.g. 3.2m by 10m by 3.2m in height"
                  className="mt-2 w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                />
              </div>
              <div>
                <label className="text-xs text-white/60 uppercase tracking-wider">Short description (EN)</label>
                <input
                  type="text"
                  value={cardDraft.descriptionEn}
                  onChange={(e) => updateCard({ descriptionEn: e.target.value })}
                  className="mt-2 w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                />
              </div>
              <div>
                <label className="text-xs text-white/60 uppercase tracking-wider">Short description (RO)</label>
                <input
                  type="text"
                  value={cardDraft.descriptionRo}
                  onChange={(e) => updateCard({ descriptionRo: e.target.value })}
                  className="mt-2 w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                />
              </div>
            </div>

            <div className="mt-5">
              <label className="text-xs text-white/60 uppercase tracking-wider">Landing Card Thumbnail Image</label>
              <div className="mt-2">
                <SimpleGallery
                  label=""
                  value={cardImageMedia}
                  onChange={(imgs) => setCardImageMedia(imgs.slice(-1))}
                />
              </div>
              <p className="text-xs text-white/40 mt-2">
                Upload one image for this model's thumbnail card on the landing page. Built-in models
                fall back to their original artwork if left empty.
              </p>
            </div>
          </div>
        )}

        {sections.map((section, index) => (
          <div key={`${section.sectionName}-${index}`} className="bg-[#0f1419] border border-[#1a1f2e] rounded-lg p-6">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <h2 className="text-lg font-semibold text-white">{section.sectionName}</h2>
              {/* AI lives only on text-heavy sections (specs, details, long prose). */}
              {isTextHeavySection(section) && (
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Generate only makes sense for a model's own detail content. */}
                  {modelEntry && section.sectionName === "Model Details" && (
                    <button
                      onClick={handleGenerateFromModels}
                      disabled={aiBusy !== null || saving}
                      title={aiAvailable ? "Draft specs, details, inclusions & prices based on your other models" : "Requires ANTHROPIC_API_KEY — add the key and redeploy the edge function"}
                      className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] hover:from-[#6d28d9] hover:to-[#4338ca] disabled:opacity-40 rounded-lg text-white text-xs transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {aiBusy === "generate" ? "Generating…" : "AI: Generate content"}
                    </button>
                  )}
                  <button
                    onClick={() => handleTranslateSection(section)}
                    disabled={aiBusy !== null || saving}
                    title={aiAvailable ? "Fill the Romanian (RO) side from the English (EN) content" : "Requires ANTHROPIC_API_KEY — add the key and redeploy the edge function"}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white/10 hover:bg-white/20 disabled:opacity-40 rounded-lg text-white/90 text-xs transition-colors"
                  >
                    <Languages className="w-3.5 h-3.5" />
                    {aiBusy === section.id ? "Translating…" : "AI: Fill RO from EN"}
                  </button>
                </div>
              )}
            </div>
            {isTextHeavySection(section) && !aiAvailable && (
              <div className="mb-4 text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                AI needs the <code className="text-amber-300">ANTHROPIC_API_KEY</code> secret. Add it, then redeploy the
                Supabase edge function from the Make settings page.
              </div>
            )}
            {renderSection(section)}
          </div>
        ))}
      </div>
    </div>
  );
}