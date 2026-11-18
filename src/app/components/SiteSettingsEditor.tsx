import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Save, Globe, Phone, MapPin, Share2, MessageCircle, BarChart3, Search, Building2, FileText, Megaphone, Cloud, CheckCircle2, XCircle, Loader2, RefreshCw, ScanSearch, AlertTriangle, Wrench } from "lucide-react";
import { MaintenancePanel } from "./MaintenancePanel";
import { toast } from "sonner@2.0.3";
import { AdminNavigation } from "./AdminNavigation";
import { useSiteSettings, DEFAULT_SETTINGS, makeEmptyPromo, getAllPromos, type SiteSettings, type PromoItem } from "../contexts/SiteSettingsContext";
import { Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "../utils/supabase/client";
import { forceClearCMSCache } from "../utils/cms-data";
import { kvSet, kvGet, kvGetByPrefix, isEdgeFunctionDown } from "../utils/supabase-direct";
import { API_URL } from "../utils/api-url";
import { projectId } from "../utils/supabase/info";
import { replaceSupabaseUrls, extractPublicId } from "../utils/cloudinary";
import { getSection, getLocalizedContent } from "../utils/cms-data";

interface SiteSettingsEditorProps {
  onBack: () => void;
  onViewWebsite: () => void;
  onLogout: () => void;
  onViewDashboard: () => void;
  onViewLeads: () => void;
  newLeadsCount?: number;
}

export default function SiteSettingsEditor({
  onBack,
  onViewWebsite,
  onLogout,
  onViewDashboard,
  onViewLeads,
  newLeadsCount = 0,
}: SiteSettingsEditorProps) {
  const { settings, saveSettings, refreshSettings } = useSiteSettings();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState("company");
  const [expandedPromos, setExpandedPromos] = useState<Set<string>>(new Set());

  // Ensure draft has promos array (migrate legacy if needed)
  const promos: PromoItem[] = Array.isArray(draft.promos) && draft.promos.length > 0
    ? draft.promos
    : getAllPromos(draft);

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
      promos: (prev.promos && prev.promos.length > 0 ? prev.promos : getAllPromos(prev))
        .filter(p => p.id !== id),
    }));
  };

  const togglePromoExpanded = (id: string) => {
    setExpandedPromos(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // Sync draft when settings load
  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const updateField = (field: keyof SiteSettings, value: string) => {
    setDraft(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const success = await saveSettings(draft);
      if (success) {
        // Bump content version so all clients refresh
        await kvSet("content:version", Date.now().toString());

        // Try Edge Function cache bump (best effort)
        const { data: { session } } = await supabase.auth.getSession();
        if (session && !isEdgeFunctionDown()) {
          try {
            await fetch(`${API_URL}/cache/version`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session.access_token}`,
              },
              body: JSON.stringify({ version: Date.now().toString() }),
            });
          } catch { /* best effort */ }
        }

        forceClearCMSCache();
        toast.success("Site settings saved! Changes will appear across the site.", { duration: 4000 });
      } else {
        toast.error("Failed to save settings. Please try again.");
      }
    } catch {
      toast.error("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setDraft(DEFAULT_SETTINGS);
    toast.info("Reset to defaults (not saved yet).");
  };

  const sections = [
    { id: "company", label: "Company", icon: Building2 },
    { id: "contact", label: "Contact", icon: Phone },
    { id: "location", label: "Location & Maps", icon: MapPin },
    { id: "social", label: "Social Media", icon: Share2 },
    { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "seo", label: "SEO", icon: Search },
    { id: "forms", label: "Forms", icon: FileText },
    { id: "promo", label: "Promo Modal", icon: Megaphone },
    { id: "mediacdn", label: "Media CDN", icon: Cloud },
    { id: "maintenance", label: "Maintenance", icon: Wrench },
  ];

  const renderField = (
    label: string,
    field: keyof SiteSettings,
    opts?: { placeholder?: string; type?: "text" | "textarea" | "url"; help?: string }
  ) => {
    const { placeholder, type = "text", help } = opts || {};
    return (
      <div className="space-y-1.5">
        <label className="text-xs text-white/60 uppercase tracking-wider">{label}</label>
        {help && <p className="text-xs text-white/30">{help}</p>}
        {type === "textarea" ? (
          <textarea
            value={draft[field]}
            onChange={(e) => updateField(field, e.target.value)}
            rows={3}
            className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors resize-none"
            placeholder={placeholder}
          />
        ) : (
          <input
            type={type === "url" ? "url" : "text"}
            value={draft[field]}
            onChange={(e) => updateField(field, e.target.value)}
            className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
            placeholder={placeholder}
          />
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#060606] p-4 sm:p-8">
      <div className="max-w-[1400px] mx-auto">
        <AdminNavigation
          onViewWebsite={onViewWebsite}
          onViewDashboard={onViewDashboard}
          onViewLeads={onViewLeads}
          onRefresh={refreshSettings}
          onLogout={onLogout}
          newLeadsCount={newLeadsCount}
          activeView="settings"
        />

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </button>
            <div>
              <h1 className="text-white">Site Settings</h1>
              <p className="text-[#888888] text-sm">
                Manage global configuration used across the entire website
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-white/60 text-sm transition-colors"
            >
              Reset to Defaults
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-[#4f46e5] hover:bg-[#4338ca] disabled:bg-[#4f46e5]/50 rounded-lg text-white text-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>

        {/* Layout: Sidebar + Content */}
        <div className="flex gap-6 flex-col lg:flex-row">
          {/* Sidebar Nav */}
          <div className="lg:w-[220px] flex-shrink-0">
            <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 overflow-hidden lg:sticky lg:top-8">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors text-left ${
                    activeSection === s.id
                      ? "bg-[#4f46e5]/20 text-[#818cf8] border-l-2 border-[#4f46e5]"
                      : "text-white/60 hover:bg-white/5 hover:text-white border-l-2 border-transparent"
                  }`}
                >
                  <s.icon className="w-4 h-4 flex-shrink-0" />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 p-6">

              {/* ── Company ─────────────────────────── */}
              {activeSection === "company" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Building2 className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Company Information</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Legal entity details shown in the footer, terms, and privacy pages.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {renderField("Company Name", "companyName", { placeholder: "TINYPODS" })}
                    {renderField("Legal Name", "legalName", { placeholder: "TINYPODS S.R.L." })}
                    {renderField("VAT Number", "vatNumber", { placeholder: "50508421" })}
                    {renderField("EUID", "euid", { placeholder: "ROONRC.J2024019956002" })}
                    {renderField("Copyright Year", "copyrightYear", { placeholder: "2025" })}
                  </div>
                </div>
              )}

              {/* ── Contact ─────────────────────────── */}
              {activeSection === "contact" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Phone className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Contact Details</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Phone, email, and address used in the footer, contact page, WhatsApp button, and structured data.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {renderField("Phone Number", "phone", { placeholder: "+40 752 109 002" })}
                    {renderField("Email Address", "email", { placeholder: "hello@tinypods.ro" })}
                  </div>
                  {renderField("Full Address", "address", { placeholder: "Str. Bisericii nr. 5, Movilita, Romania" })}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {renderField("City / Locality", "addressLocality", { placeholder: "Movilita" })}
                    {renderField("Country Code (ISO)", "addressCountry", { placeholder: "RO" })}
                  </div>
                </div>
              )}

              {/* ── Location ────────────────────────── */}
              {activeSection === "location" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <MapPin className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Location & Maps</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Map embed coordinates and navigation links for the Contact and About pages.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {renderField("Map Latitude", "mapLatitude", { placeholder: "44.6316" })}
                    {renderField("Map Longitude", "mapLongitude", { placeholder: "26.4769" })}
                  </div>
                  {renderField("Google Maps URL", "googleMapsUrl", {
                    type: "url",
                    placeholder: "https://maps.google.com/...",
                    help: "Full URL to your Google Maps listing or a shared pin link.",
                  })}
                  {renderField("Waze URL", "wazeUrl", {
                    type: "url",
                    placeholder: "https://waze.com/ul/...",
                    help: "Waze deep-link URL for navigation to your location.",
                  })}
                </div>
              )}

              {/* ── Social Media ─────────────────────── */}
              {activeSection === "social" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Share2 className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Social Media</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Social links shown on the About page and used in structured data (schema.org).
                  </p>
                  {renderField("Facebook Page URL", "facebookUrl", {
                    type: "url",
                    placeholder: "https://www.facebook.com/...",
                  })}
                  {renderField("Instagram Profile URL", "instagramUrl", {
                    type: "url",
                    placeholder: "https://www.instagram.com/...",
                  })}
                  {renderField("TikTok Profile URL", "tiktokUrl", {
                    type: "url",
                    placeholder: "https://www.tiktok.com/@...",
                  })}
                  {renderField("YouTube Channel URL", "youtubeUrl", {
                    type: "url",
                    placeholder: "https://www.youtube.com/...",
                  })}
                  {renderField("LinkedIn Page URL", "linkedinUrl", {
                    type: "url",
                    placeholder: "https://www.linkedin.com/company/...",
                  })}
                </div>
              )}

              {/* ── WhatsApp ─────────────────────────── */}
              {activeSection === "whatsapp" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <MessageCircle className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">WhatsApp Button</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Configure the floating WhatsApp chat button visible on every public page.
                  </p>
                  {renderField("WhatsApp Number", "whatsappNumber", {
                    placeholder: "40752109002",
                    help: "Country code + number, no '+' or spaces (e.g. 40752109002).",
                  })}
                  {renderField("Default Message (English)", "whatsappMessageEn", {
                    type: "textarea",
                    placeholder: "Hello, I am interested in one of your tinyhomes!",
                  })}
                  {renderField("Default Message (Romanian)", "whatsappMessageRo", {
                    type: "textarea",
                    placeholder: "Bună ziua, sunt interessat de una dintre casele dumneavoastră modulare!",
                  })}
                </div>
              )}

              {/* ── Analytics ────────────────────────── */}
              {activeSection === "analytics" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <BarChart3 className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Analytics & Tracking</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Tracking pixel and analytics IDs. Changes take effect on next page load.
                  </p>
                  {renderField("Meta (Facebook) Pixel ID", "metaPixelId", {
                    placeholder: "1080502560385030",
                    help: "Found in your Meta Events Manager. Leave blank to disable.",
                  })}
                  {renderField("Hotjar Site ID", "hotjarId", {
                    placeholder: "6627620",
                    help: "Found in your Hotjar dashboard under Site Settings. Leave blank to disable.",
                  })}
                </div>
              )}

              {/* ── SEO ──────────────────────────────── */}
              {activeSection === "seo" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Search className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">SEO & Meta Tags</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Default metadata used across the site for search engines and social sharing.
                  </p>
                  {renderField("Site URL (canonical)", "siteUrl", {
                    type: "url",
                    placeholder: "https://www.tinypods.ro",
                    help: "The primary domain with https:// and www if used. No trailing slash.",
                  })}
                  {renderField("Default Meta Description (English)", "defaultMetaDescriptionEn", {
                    type: "textarea",
                    placeholder: "TINYPODS builds premium modular tiny homes...",
                  })}
                  {renderField("Default Meta Description (Romanian)", "defaultMetaDescriptionRo", {
                    type: "textarea",
                    placeholder: "TINYPODS construiește case modulare premium...",
                  })}
                  {renderField("Default Keywords", "defaultKeywords", {
                    type: "textarea",
                    placeholder: "tiny homes Romania, modular homes, passive house...",
                    help: "Comma-separated keywords. Used in the meta keywords tag.",
                  })}
                </div>
              )}

              {/* ── Promo Modal ───────────────────────── */}
              {activeSection === "promo" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Megaphone className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Promo Modal</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Manage multiple promo deals. Visitors see the first enabled promo. Broadcast emails can use any of them.
                  </p>

                  <div className="space-y-1.5">
                    <label className="text-xs text-white/60 uppercase tracking-wider">Open Delay (ms)</label>
                    <p className="text-xs text-white/30">How long to wait after page load before opening the modal.</p>
                    <input
                      type="number"
                      min={0}
                      value={draft.promoDelayMs}
                      onChange={(e) => setDraft(prev => ({ ...prev, promoDelayMs: Number(e.target.value) || 0 }))}
                      className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
                    />
                  </div>

                  <div className="space-y-3">
                    {promos.map((p) => {
                      const isOpen = expandedPromos.has(p.id);
                      return (
                        <div key={p.id} className={`bg-[#1a1f2e] border rounded-lg overflow-hidden transition-colors ${isOpen ? "border-[#4f46e5]/40" : "border-[#2a3142] hover:border-[#3a4258]"}`}>
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => togglePromoExpanded(p.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                togglePromoExpanded(p.id);
                              }
                            }}
                            className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none"
                          >
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); updatePromo(p.id, { enabled: !p.enabled }); }}
                              className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${p.enabled ? "bg-[#2f8f6f]" : "bg-[#2a3142]"}`}
                              aria-pressed={p.enabled}
                              title={p.enabled ? "Enabled — visible on site" : "Disabled"}
                            >
                              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${p.enabled ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                            </button>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-white text-sm truncate">{p.name || "(unnamed promo)"}</p>
                                {p.enabled && (
                                  <span className="text-[10px] uppercase tracking-wider text-[#2f8f6f] bg-[#2f8f6f]/15 px-1.5 py-0.5 rounded">Live</span>
                                )}
                              </div>
                              {!isOpen && (p.headlineEn || p.subEn) && (
                                <p className="text-white/40 text-xs truncate mt-0.5">
                                  {[p.headlineEn, p.subEn].filter(Boolean).join(" — ")}
                                </p>
                              )}
                            </div>

                            <span className="p-1.5 text-white/60" title={isOpen ? "Collapse" : "Expand"}>
                              {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); removePromo(p.id); }}
                              className="p-1.5 text-red-400 hover:text-red-300"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {isOpen && (
                            <div className="px-4 pb-4 border-t border-[#2a3142] pt-4 space-y-4">
                              <div className="space-y-1">
                                <label className="text-[10px] text-white/50 uppercase tracking-wider">Internal Name</label>
                                <input
                                  type="text"
                                  value={p.name}
                                  onChange={(e) => updatePromo(p.id, { name: e.target.value })}
                                  placeholder="e.g. Summer Sale 2025"
                                  className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                                />
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {(["En", "Ro"] as const).map((suffix) => (
                                <div key={suffix} className="space-y-3">
                                  <h4 className="text-white/80 text-xs uppercase tracking-wider">
                                    {suffix === "En" ? "English" : "Romanian"}
                                  </h4>
                                  {([
                                    ["Headline", `headline${suffix}` as const],
                                    ["Sub-headline", `sub${suffix}` as const],
                                    ["Tagline", `tagline${suffix}` as const],
                                  ]).map(([label, key]) => (
                                    <div key={key} className="space-y-1">
                                      <label className="text-[10px] text-white/50 uppercase tracking-wider">{label}</label>
                                      <input
                                        type="text"
                                        value={(p as any)[key] || ""}
                                        onChange={(e) => updatePromo(p.id, { [key]: e.target.value } as any)}
                                        className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                                      />
                                    </div>
                                  ))}
                                  <div className="space-y-1">
                                    <label className="text-[10px] text-white/50 uppercase tracking-wider">Body</label>
                                    <textarea
                                      value={(p as any)[`body${suffix}`] || ""}
                                      onChange={(e) => updatePromo(p.id, { [`body${suffix}`]: e.target.value } as any)}
                                      rows={3}
                                      className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568] resize-none"
                                    />
                                  </div>
                                  {([
                                    ["Primary Button", `primary${suffix}` as const],
                                    ["Secondary Button", `secondary${suffix}` as const],
                                    ["Footer Note", `footer${suffix}` as const],
                                  ]).map(([label, key]) => (
                                    <div key={key} className="space-y-1">
                                      <label className="text-[10px] text-white/50 uppercase tracking-wider">{label}</label>
                                      <input
                                        type="text"
                                        value={(p as any)[key] || ""}
                                        onChange={(e) => updatePromo(p.id, { [key]: e.target.value } as any)}
                                        className="w-full bg-[#0f1421] border border-[#2a3142] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5568]"
                                      />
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

                  <button
                    type="button"
                    onClick={addPromo}
                    className="w-full flex items-center justify-center gap-2 bg-[#2f8f6f] hover:bg-[#267559] text-white rounded-lg px-4 py-3 text-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Promo
                  </button>
                </div>
              )}

              {/* ── Media CDN (Cloudinary) ───────────── */}
              {activeSection === "mediacdn" && (
                <CloudinaryCDNSection draft={draft} setDraft={setDraft} />
              )}

              {/* ── Maintenance (Backup / Hero / Cache) ── */}
              {activeSection === "maintenance" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Wrench className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Maintenance &amp; Tools</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Backups, the hero-image fallback helper, and cache diagnostics — everything for keeping
                    the site running, kept out of the content dashboard.
                  </p>
                  <MaintenancePanel />
                </div>
              )}

              {/* ── Forms ─────────────────────────────── */}
              {activeSection === "forms" && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <FileText className="w-5 h-5 text-[#818cf8]" />
                    <h2 className="text-white">Contact Form</h2>
                  </div>
                  <p className="text-white/40 text-sm -mt-4">
                    Choose which contact/configure form is displayed to visitors on the website.
                  </p>

                  <div className="space-y-3">
                    <label className="text-xs text-white/60 uppercase tracking-wider">Active Form</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Form 1 - Classic */}
                      <button
                        type="button"
                        onClick={() => setDraft(prev => ({ ...prev, activeFormType: "form1" }))}
                        className={`relative p-5 rounded-lg border-2 text-left transition-all duration-200 ${
                          draft.activeFormType === "form1"
                            ? "border-[#4f46e5] bg-[#4f46e5]/10"
                            : "border-[#2a3142] hover:border-[#4a5568]"
                        }`}
                      >
                        {draft.activeFormType === "form1" && (
                          <div className="absolute top-3 right-3 w-5 h-5 bg-[#4f46e5] rounded-full flex items-center justify-center">
                            <span className="text-white text-xs">✓</span>
                          </div>
                        )}
                        <p className="text-white text-sm mb-1">Form 1 — Classic</p>
                        <p className="text-white/40 text-xs">
                          Original form with model selection, configuration with prices, phone country selector, project type, and location fields.
                        </p>
                      </button>

                      {/* Form 2 - Modern Stepper */}
                      <button
                        type="button"
                        onClick={() => setDraft(prev => ({ ...prev, activeFormType: "form2" }))}
                        className={`relative p-5 rounded-lg border-2 text-left transition-all duration-200 ${
                          draft.activeFormType === "form2"
                            ? "border-[#4f46e5] bg-[#4f46e5]/10"
                            : "border-[#2a3142] hover:border-[#4a5568]"
                        }`}
                      >
                        {draft.activeFormType === "form2" && (
                          <div className="absolute top-3 right-3 w-5 h-5 bg-[#4f46e5] rounded-full flex items-center justify-center">
                            <span className="text-white text-xs">✓</span>
                          </div>
                        )}
                        <p className="text-white text-sm mb-1">Form 2 — Modern Stepper</p>
                        <p className="text-white/40 text-xs">
                          Simplified 3-step form with model thumbnail, configuration details (no prices), and minimal contact fields.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Form 2 model card images */}
                  <div className="border-t border-[#2a3142] pt-6 space-y-4">
                    <div>
                      <h3 className="text-white text-sm font-medium mb-1">Form 2 — Model Card Images</h3>
                      <p className="text-white/40 text-xs">
                        Choose which gallery photo appears on each model card in the stepper's first step.
                        Leave empty to use the model's first gallery image.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <ModelImageField
                        label="Black Star Card"
                        pageId="black-star-detail"
                        value={draft.formModelImageBlackStar || ""}
                        onChange={(url) => updateField("formModelImageBlackStar", url)}
                      />
                      <ModelImageField
                        label="Bunkie Card"
                        pageId="bunky-detail"
                        value={draft.formModelImageBunky || ""}
                        onChange={(url) => updateField("formModelImageBunky", url)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Cloudinary CDN settings section (with live migration tool)
// ──────────────────────────────────────────────────────────────────────────────

type MigrationStatus = "idle" | "listing" | "migrating" | "done" | "error";

interface MigrationProgress {
  total: number;
  done: number;
  failed: number;
  log: string[];
}

interface AuditFile {
  name: string;
  path: string; // e.g. "cms/123_abc.webp"
  size: number;
  supabaseUrl: string;
  cloudinaryUrl: string | null;
  publicId: string | null;
}

interface AuditResult {
  total: number;
  used: AuditFile[];
  orphaned: AuditFile[];
  orphanedBytes: number;
}

// Hero seed source file — never delete this one (used by hero-cache.ts fallback).
const PROTECTED_FILENAMES = new Set<string>(["1772783856746_hvyixe_26.webp"]);

function CloudinaryCDNSection({
  draft,
  setDraft,
}: {
  draft: SiteSettings;
  setDraft: React.Dispatch<React.SetStateAction<SiteSettings>>;
}) {
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "ok" | "fail">("idle");
  const [migStatus, setMigStatus] = useState<MigrationStatus>("idle");
  const [migProgress, setMigProgress] = useState<MigrationProgress>({ total: 0, done: 0, failed: 0, log: [] });
  const [urlReplaceStatus, setUrlReplaceStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const abortRef = useRef(false);

  // Audit + cleanup state
  const [auditStatus, setAuditStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [auditLog, setAuditLog] = useState<string[]>([]);
  const [deleteStatus, setDeleteStatus] = useState<"idle" | "deleting" | "done" | "error">("idle");
  const [deleteLog, setDeleteLog] = useState<string[]>([]);

  const updateField = (field: keyof SiteSettings, value: string | boolean) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  // ── Test connection ──────────────────────────────────────────────
  const testConnection = async () => {
    setTestStatus("testing");
    try {
      // Try to get account info via unsigned ping: upload a 1×1 transparent PNG
      const tinyPng = await fetch(
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
      ).then((r) => r.blob());
      const file = new File([tinyPng], "test.png", { type: "image/png" });
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", draft.cloudinaryUploadPreset);
      const resp = await fetch(
        `https://api.cloudinary.com/v1_1/${draft.cloudinaryCloudName}/image/upload`,
        { method: "POST", body: formData }
      );
      if (resp.ok) {
        setTestStatus("ok");
      } else {
        const err = await resp.json().catch(() => ({}));
        console.error("Cloudinary test failed:", err);
        setTestStatus("fail");
      }
    } catch (e) {
      console.error("Cloudinary test error:", e);
      setTestStatus("fail");
    }
  };

  // ── Migration ────────────────────────────────────────────────────
  const startMigration = async () => {
    if (!draft.cloudinaryCloudName || !draft.cloudinaryUploadPreset) {
      toast.error("Enter Cloud Name and Upload Preset first.");
      return;
    }
    abortRef.current = false;
    setMigStatus("listing");
    setMigProgress({ total: 0, done: 0, failed: 0, log: [] });

    const addLog = (msg: string) =>
      setMigProgress((p) => ({ ...p, log: [msg, ...p.log].slice(0, 60) }));

    try {
      // List files in Supabase storage (public media bucket)
      addLog("Listing files in Supabase storage…");
      const { data: files, error } = await supabase.storage
        .from("media")
        .list("cms", { limit: 1000 });

      if (error) {
        addLog(`❌ Failed to list files: ${error.message}`);
        setMigStatus("error");
        return;
      }
      if (!files || files.length === 0) {
        addLog("No files found in media/cms.");
        setMigStatus("done");
        return;
      }

      // Load existing URL map
      const existingMap: Record<string, string> =
        (await kvGet("cloudinary:url-map")) || {};

      const imageFiles = files.filter((f) => f.name && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(f.name));
      setMigStatus("migrating");
      setMigProgress({ total: imageFiles.length, done: 0, failed: 0, log: [] });
      addLog(`Found ${imageFiles.length} image(s) to migrate.`);

      const urlMap: Record<string, string> = { ...existingMap };
      let doneCount = 0;
      let failedCount = 0;

      for (const file of imageFiles) {
        if (abortRef.current) {
          addLog("⏹ Migration cancelled.");
          break;
        }
        const supabaseUrl = `https://${projectId}.supabase.co/storage/v1/object/public/media/cms/${file.name}`;

        // Skip already migrated
        if (urlMap[supabaseUrl]) {
          doneCount++;
          setMigProgress((p) => ({ ...p, done: doneCount }));
          addLog(`⏭ Already migrated: ${file.name}`);
          continue;
        }

        try {
          const formData = new FormData();
          formData.append("file", supabaseUrl);
          formData.append("upload_preset", draft.cloudinaryUploadPreset);
          const resp = await fetch(
            `https://api.cloudinary.com/v1_1/${draft.cloudinaryCloudName}/image/upload`,
            { method: "POST", body: formData }
          );
          if (resp.ok) {
            const data = await resp.json();
            urlMap[supabaseUrl] = data.secure_url;
            doneCount++;
            setMigProgress((p) => ({ ...p, done: doneCount }));
            addLog(`✅ ${file.name} → ${data.secure_url}`);
          } else {
            const err = await resp.json().catch(() => ({}));
            failedCount++;
            doneCount++;
            setMigProgress((p) => ({ ...p, done: doneCount, failed: failedCount }));
            addLog(`❌ ${file.name}: ${err?.error?.message ?? "upload failed"}`);
          }
        } catch (e: any) {
          failedCount++;
          doneCount++;
          setMigProgress((p) => ({ ...p, done: doneCount, failed: failedCount }));
          addLog(`❌ ${file.name}: ${e?.message ?? "network error"}`);
        }

        // Save progress every 5 files
        if (doneCount % 5 === 0) {
          await kvSet("cloudinary:url-map", urlMap);
        }
      }

      // Final save
      await kvSet("cloudinary:url-map", urlMap);
      addLog(`✅ Migration complete. ${doneCount - failedCount} succeeded, ${failedCount} failed.`);
      setMigStatus("done");
    } catch (e: any) {
      setMigProgress((p) => ({ ...p, log: [`Fatal error: ${e?.message}`, ...p.log] }));
      setMigStatus("error");
    }
  };

  // ── Replace URLs in CMS content ──────────────────────────────────
  const replaceUrlsInContent = async () => {
    setUrlReplaceStatus("running");
    try {
      const urlMap: Record<string, string> = (await kvGet("cloudinary:url-map")) || {};
      if (Object.keys(urlMap).length === 0) {
        toast.error("No URL map found. Run migration first.");
        setUrlReplaceStatus("idle");
        return;
      }

      // Scan KV entries by prefix and replace Supabase URLs with Cloudinary URLs
      const prefixes = ["page:", "section:", "content:", "site:"];
      let replaced = 0;
      for (const prefix of prefixes) {
        const entries = await kvGetByPrefix(prefix).catch(() => [] as { key: string; value: any }[]);
        for (const { key, value } of entries) {
          if (!value) continue;
          const serialized = JSON.stringify(value);
          const updated = replaceSupabaseUrls(serialized, urlMap);
          if (updated !== serialized) {
            await kvSet(key, JSON.parse(updated));
            replaced++;
          }
        }
      }

      toast.success(`URL replacement complete. Updated ${replaced} content entries.`);
      setUrlReplaceStatus("done");
    } catch (e: any) {
      toast.error(`URL replacement failed: ${e?.message}`);
      setUrlReplaceStatus("error");
    }
  };

  // ── Storage Audit (read-only) ────────────────────────────────────
  // Cross-references every file in the Supabase media/cms bucket against all
  // CMS content (and the Cloudinary URL map) to find files no longer referenced.
  const runAudit = async () => {
    setAuditStatus("running");
    setAudit(null);
    setAuditLog([]);
    const log = (m: string) => setAuditLog((p) => [m, ...p].slice(0, 80));
    const normUrl = (u: string) => u.split("?")[0].trim();

    try {
      // 1. Build the set of URLs actually referenced anywhere in CMS content.
      //    Exclude the media catalog and the cloudinary map itself (those are
      //    catalogs, not "usage").
      log("Scanning CMS content for referenced image URLs…");
      const allEntries = await kvGetByPrefix("").catch(() => [] as { key: string; value: any }[]);
      const referenced = new Set<string>();
      for (const { key, value } of allEntries) {
        if (key.startsWith("media:") || key.startsWith("cloudinary:")) continue;
        if (!value) continue;
        const s = typeof value === "string" ? value : JSON.stringify(value);
        const matches = s.match(/https?:\/\/[^"'\\\s)]+/g) || [];
        for (const m of matches) referenced.add(normUrl(m));
      }
      log(`Found ${referenced.size} distinct URL(s) referenced in content.`);

      // 2. Load the Cloudinary URL map (supabaseUrl -> cloudinaryUrl).
      const urlMap: Record<string, string> = (await kvGet("cloudinary:url-map")) || {};

      // 3. List every file in the media/cms bucket.
      log("Listing files in Supabase media/cms…");
      const { data: files, error } = await supabase.storage
        .from("media")
        .list("cms", { limit: 1000, sortBy: { column: "name", order: "asc" } });
      if (error) {
        log(`❌ Failed to list storage: ${error.message}`);
        setAuditStatus("error");
        return;
      }
      const imageFiles = (files || []).filter(
        (f) => f.name && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(f.name),
      );
      log(`Found ${imageFiles.length} file(s) in storage.`);

      // 4. Classify each file as used or orphaned.
      const used: AuditFile[] = [];
      const orphaned: AuditFile[] = [];
      for (const f of imageFiles) {
        const supabaseUrl = `https://${projectId}.supabase.co/storage/v1/object/public/media/cms/${f.name}`;
        const cloudinaryUrl = urlMap[supabaseUrl] || null;
        const publicId = cloudinaryUrl ? extractPublicId(cloudinaryUrl) : null;
        const item: AuditFile = {
          name: f.name,
          path: `cms/${f.name}`,
          size: (f as any)?.metadata?.size ?? 0,
          supabaseUrl,
          cloudinaryUrl,
          publicId,
        };

        const isProtected = PROTECTED_FILENAMES.has(f.name);
        const isUsed =
          isProtected ||
          referenced.has(normUrl(supabaseUrl)) ||
          (cloudinaryUrl ? referenced.has(normUrl(cloudinaryUrl)) : false);

        if (isUsed) used.push(item);
        else orphaned.push(item);
      }

      const orphanedBytes = orphaned.reduce((sum, o) => sum + (o.size || 0), 0);
      setAudit({ total: imageFiles.length, used, orphaned, orphanedBytes });
      log(`✅ Audit complete: ${used.length} used, ${orphaned.length} orphaned.`);
      setAuditStatus("done");
    } catch (e: any) {
      log(`Fatal error: ${e?.message}`);
      setAuditStatus("error");
    }
  };

  // ── Delete orphaned files (Supabase + Cloudinary) ────────────────
  const deleteOrphans = async () => {
    if (!audit || audit.orphaned.length === 0) return;
    const count = audit.orphaned.length;
    const confirmed = window.confirm(
      `Delete ${count} orphaned file(s) from BOTH Supabase Storage and Cloudinary?\n\n` +
        `This is permanent. Files currently referenced in your content are NOT in this list and will not be touched.`,
    );
    if (!confirmed) return;

    setDeleteStatus("deleting");
    setDeleteLog([]);
    const log = (m: string) => setDeleteLog((p) => [m, ...p].slice(0, 80));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        log("❌ You must be logged in to delete files.");
        setDeleteStatus("error");
        return;
      }

      const orphans = audit.orphaned;

      // 1. Delete from Supabase Storage (service role, server-side).
      log(`Deleting ${orphans.length} file(s) from Supabase Storage…`);
      const storageResp = await fetch(`${API_URL}/cloudinary/delete-storage`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ paths: orphans.map((o) => o.path) }),
      });
      const storageData = await storageResp.json().catch(() => ({}));
      if (storageResp.ok) {
        log(`✅ Supabase: removed ${storageData.removed ?? 0} file(s).`);
        if (storageData.errors?.length) log(`⚠️ Supabase errors: ${storageData.errors.join("; ")}`);
      } else {
        log(`❌ Supabase delete failed: ${storageData.error ?? storageResp.status}`);
      }

      // 2. Destroy on Cloudinary (signed, server-side). Only those with a known publicId.
      const publicIds = orphans.map((o) => o.publicId).filter((id): id is string => !!id);
      if (publicIds.length > 0) {
        log(`Destroying ${publicIds.length} asset(s) on Cloudinary…`);
        const cldResp = await fetch(`${API_URL}/cloudinary/destroy`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            publicIds,
            cloudName: draft.cloudinaryCloudName,
            apiKey: draft.cloudinaryApiKey,
          }),
        });
        const cldData = await cldResp.json().catch(() => ({}));
        if (cldResp.ok) {
          log(`✅ Cloudinary: destroyed ${cldData.destroyed ?? 0} asset(s).`);
          if (cldData.failed?.length) {
            log(`⚠️ Cloudinary failures: ${cldData.failed.map((f: any) => `${f.publicId} (${f.reason})`).join("; ")}`);
          }
        } else {
          log(`❌ Cloudinary destroy failed: ${cldData.error ?? cldResp.status}`);
        }
      } else {
        log("ℹ️ No Cloudinary public IDs found for orphans (nothing migrated for these).");
      }

      // 3. Prune the URL map so it only contains live entries.
      const urlMap: Record<string, string> = (await kvGet("cloudinary:url-map")) || {};
      let pruned = 0;
      for (const o of orphans) {
        if (urlMap[o.supabaseUrl]) {
          delete urlMap[o.supabaseUrl];
          pruned++;
        }
      }
      if (pruned > 0) {
        await kvSet("cloudinary:url-map", urlMap);
        log(`✅ Pruned ${pruned} stale entry/entries from the URL map.`);
      }

      log("✅ Cleanup complete.");
      setDeleteStatus("done");
      toast.success(`Deleted ${orphans.length} orphaned file(s).`);
      // Refresh audit to reflect the new state.
      await runAudit();
    } catch (e: any) {
      log(`Fatal error: ${e?.message}`);
      setDeleteStatus("error");
      toast.error(`Cleanup failed: ${e?.message}`);
    }
  };

  const fmtBytes = (b: number) =>
    b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

  const pct =
    migProgress.total > 0
      ? Math.round((migProgress.done / migProgress.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <Cloud className="w-5 h-5 text-[#818cf8]" />
        <h2 className="text-white">Media CDN — Cloudinary</h2>
      </div>
      <p className="text-white/40 text-sm -mt-4">
        Route image uploads and delivery through Cloudinary to eliminate Supabase egress costs and
        get a global CDN with automatic format/quality optimisation.
      </p>

      {/* Enable toggle */}
      <div className="flex items-center justify-between p-4 bg-[#1a1f2e] border border-[#2a3142] rounded-lg">
        <div>
          <p className="text-white text-sm font-medium">Enable Cloudinary CDN</p>
          <p className="text-white/40 text-xs mt-0.5">New uploads will go to Cloudinary instead of Supabase.</p>
        </div>
        <button
          type="button"
          onClick={() => updateField("cloudinaryEnabled", !draft.cloudinaryEnabled)}
          className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${draft.cloudinaryEnabled ? "bg-[#2f8f6f]" : "bg-[#2a3142]"}`}
          aria-pressed={!!draft.cloudinaryEnabled}
        >
          <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${draft.cloudinaryEnabled ? "translate-x-[26px]" : "translate-x-1"}`} />
        </button>
      </div>

      {/* Credentials */}
      <div className="space-y-4">
        <h3 className="text-white/70 text-xs uppercase tracking-wider">Credentials</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-white/60 uppercase tracking-wider">Cloud Name</label>
            <input
              type="text"
              value={draft.cloudinaryCloudName || ""}
              onChange={(e) => updateField("cloudinaryCloudName", e.target.value)}
              placeholder="driv1havv"
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-white/60 uppercase tracking-wider">Upload Preset <span className="normal-case text-white/30">(unsigned)</span></label>
            <input
              type="text"
              value={draft.cloudinaryUploadPreset || ""}
              onChange={(e) => updateField("cloudinaryUploadPreset", e.target.value)}
              placeholder="bluehand"
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-white/60 uppercase tracking-wider">API Key <span className="normal-case text-white/30">(optional for unsigned)</span></label>
            <input
              type="text"
              value={draft.cloudinaryApiKey || ""}
              onChange={(e) => updateField("cloudinaryApiKey", e.target.value)}
              placeholder="896974791334947"
              className="w-full bg-[#1a1f2e] border border-[#2a3142] rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#4a5568] transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-white/60 uppercase tracking-wider">API Secret <span className="normal-case text-white/30">(server-side)</span></label>
            <div className="w-full bg-[#0f1421] border border-[#2a3142] rounded-lg px-4 py-3 text-white/50 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
              Stored securely as the <code className="text-[#818cf8] mx-1">CLOUDINARY_API_SECRET</code> server secret — never exposed to the browser.
            </div>
          </div>
        </div>

        {/* Test connection */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={testConnection}
            disabled={testStatus === "testing" || !draft.cloudinaryCloudName || !draft.cloudinaryUploadPreset}
            className="flex items-center gap-2 px-4 py-2 bg-[#4f46e5]/20 hover:bg-[#4f46e5]/30 disabled:opacity-40 border border-[#4f46e5]/40 rounded-lg text-[#818cf8] text-sm transition-colors"
          >
            {testStatus === "testing" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Test Connection
          </button>
          {testStatus === "ok" && (
            <span className="flex items-center gap-1.5 text-green-400 text-sm">
              <CheckCircle2 className="w-4 h-4" /> Connected successfully
            </span>
          )}
          {testStatus === "fail" && (
            <span className="flex items-center gap-1.5 text-red-400 text-sm">
              <XCircle className="w-4 h-4" /> Connection failed — check credentials
            </span>
          )}
        </div>
      </div>

      {/* Delivery URL preview */}
      {draft.cloudinaryCloudName && (
        <div className="p-3 bg-[#0f1421] border border-[#2a3142] rounded-lg text-xs text-white/50 font-mono break-all">
          <span className="text-white/30">CDN base: </span>
          <span className="text-[#818cf8]">
            https://res.cloudinary.com/{draft.cloudinaryCloudName}/image/upload/f_auto,q_auto/
          </span>
          <span className="text-white/30">{"<public_id>"}</span>
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-[#2a3142] pt-6">
        <h3 className="text-white text-sm font-medium mb-1">Migrate Existing Images</h3>
        <p className="text-white/40 text-xs mb-4">
          Fetch all images from Supabase Storage and upload them to Cloudinary. A URL map is saved
          so existing content still resolves. Run this once when Supabase is available, then enable
          the CDN toggle above and save.
        </p>

        {migStatus === "idle" || migStatus === "done" || migStatus === "error" ? (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={startMigration}
              disabled={!draft.cloudinaryCloudName || !draft.cloudinaryUploadPreset}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#2f8f6f] hover:bg-[#267559] disabled:opacity-40 rounded-lg text-white text-sm transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              {migStatus === "done" ? "Re-run Migration" : "Start Migration"}
            </button>
            {migStatus === "done" && (
              <button
                type="button"
                onClick={replaceUrlsInContent}
                disabled={urlReplaceStatus === "running"}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5]/20 hover:bg-[#4f46e5]/30 disabled:opacity-40 border border-[#4f46e5]/40 rounded-lg text-[#818cf8] text-sm transition-colors"
              >
                {urlReplaceStatus === "running" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Replace URLs in CMS Content
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => { abortRef.current = true; }}
            className="flex items-center gap-2 px-5 py-2.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 rounded-lg text-red-400 text-sm transition-colors"
          >
            Stop Migration
          </button>
        )}

        {/* Progress bar */}
        {(migStatus === "migrating" || migStatus === "listing") && (
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-xs text-white/50">
              <span>
                {migStatus === "listing" ? "Listing files…" : `${migProgress.done} / ${migProgress.total} files`}
              </span>
              <span>{pct}%</span>
            </div>
            <div className="h-2 bg-[#1a1f2e] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2f8f6f] rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            {migProgress.failed > 0 && (
              <p className="text-red-400 text-xs">{migProgress.failed} failed</p>
            )}
          </div>
        )}

        {/* Log output */}
        {migProgress.log.length > 0 && (
          <div className="mt-4 bg-[#0a0d14] border border-[#2a3142] rounded-lg p-3 max-h-52 overflow-y-auto">
            {migProgress.log.map((line, i) => (
              <p key={i} className="text-xs font-mono text-white/50 leading-5">{line}</p>
            ))}
          </div>
        )}

        {migStatus === "done" && (
          <div className="mt-3 flex items-center gap-2 text-green-400 text-sm">
            <CheckCircle2 className="w-4 h-4" />
            Migration complete! Enable Cloudinary above and save settings.
          </div>
        )}
      </div>

      {/* ── Storage Audit & Cleanup ─────────────────────────────────── */}
      <div className="border-t border-[#2a3142] pt-6">
        <h3 className="text-white text-sm font-medium mb-1 flex items-center gap-2">
          <ScanSearch className="w-4 h-4 text-[#818cf8]" />
          Storage Audit & Cleanup
        </h3>
        <p className="text-white/40 text-xs mb-4">
          Cross-references every file in the Supabase <code className="text-white/60">media/cms</code> bucket
          against all live CMS content and the Cloudinary URL map. Files not referenced anywhere are
          flagged as orphaned (old editor leftovers). The hero seed image is protected and never deleted.
          <strong className="text-white/70"> This step only reads — nothing is deleted until you click delete.</strong>
        </p>

        <button
          type="button"
          onClick={runAudit}
          disabled={auditStatus === "running"}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5]/20 hover:bg-[#4f46e5]/30 disabled:opacity-40 border border-[#4f46e5]/40 rounded-lg text-[#818cf8] text-sm transition-colors"
        >
          {auditStatus === "running" ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
          {auditStatus === "running" ? "Auditing…" : "Run Audit"}
        </button>

        {/* Audit log */}
        {auditLog.length > 0 && (
          <div className="mt-4 bg-[#0a0d14] border border-[#2a3142] rounded-lg p-3 max-h-44 overflow-y-auto">
            {auditLog.map((line, i) => (
              <p key={i} className="text-xs font-mono text-white/50 leading-5">{line}</p>
            ))}
          </div>
        )}

        {/* Audit results */}
        {audit && auditStatus === "done" && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[#1a1f2e] border border-[#2a3142] rounded-lg p-3 text-center">
                <p className="text-white text-2xl font-semibold">{audit.total}</p>
                <p className="text-white/40 text-xs uppercase tracking-wider mt-1">Total Files</p>
              </div>
              <div className="bg-[#1a1f2e] border border-[#2f8f6f]/30 rounded-lg p-3 text-center">
                <p className="text-[#3ddc97] text-2xl font-semibold">{audit.used.length}</p>
                <p className="text-white/40 text-xs uppercase tracking-wider mt-1">In Use</p>
              </div>
              <div className="bg-[#1a1f2e] border border-amber-500/30 rounded-lg p-3 text-center">
                <p className="text-amber-400 text-2xl font-semibold">{audit.orphaned.length}</p>
                <p className="text-white/40 text-xs uppercase tracking-wider mt-1">Orphaned</p>
              </div>
            </div>

            {audit.orphaned.length > 0 ? (
              <>
                <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-amber-200/80 text-xs">
                    {audit.orphaned.length} file(s) (~{fmtBytes(audit.orphanedBytes)}) are not referenced
                    in any content. Deleting removes them from both Supabase Storage and Cloudinary.
                  </p>
                </div>

                {/* Orphan list */}
                <div className="bg-[#0a0d14] border border-[#2a3142] rounded-lg max-h-52 overflow-y-auto divide-y divide-[#1a1f2e]">
                  {audit.orphaned.map((o) => (
                    <div key={o.name} className="flex items-center justify-between px-3 py-2 text-xs">
                      <span className="text-white/50 font-mono truncate mr-3">{o.name}</span>
                      <span className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-white/30">{fmtBytes(o.size)}</span>
                        {o.cloudinaryUrl ? (
                          <span className="text-[#3ddc97]/70" title="Has Cloudinary copy">CDN</span>
                        ) : (
                          <span className="text-white/20" title="No Cloudinary copy">—</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={deleteOrphans}
                  disabled={deleteStatus === "deleting"}
                  className="flex items-center gap-2 px-5 py-2.5 bg-red-500/20 hover:bg-red-500/30 disabled:opacity-40 border border-red-500/40 rounded-lg text-red-400 text-sm transition-colors"
                >
                  {deleteStatus === "deleting" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  {deleteStatus === "deleting"
                    ? "Deleting…"
                    : `Delete ${audit.orphaned.length} Orphaned File(s)`}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <CheckCircle2 className="w-4 h-4" />
                No orphaned files — storage is clean.
              </div>
            )}

            {/* Delete log */}
            {deleteLog.length > 0 && (
              <div className="bg-[#0a0d14] border border-[#2a3142] rounded-lg p-3 max-h-44 overflow-y-auto">
                {deleteLog.map((line, i) => (
                  <p key={i} className="text-xs font-mono text-white/50 leading-5">{line}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Promo image picker — choose two stock-model images from BlackStar / Bunkie galleries
// ──────────────────────────────────────────────────────────────────────────────

interface GalleryImage {
  id: string;
  url: string;
}

const MODEL_GALLERIES = [
  { key: "black-star", label: "BlackStar", pageId: "black-star-detail" },
  { key: "bunky", label: "Bunkie", pageId: "bunky-detail" },
] as const;

function PromoImagePicker({
  promo,
  updatePromo,
}: {
  promo: PromoItem;
  updatePromo: (id: string, patch: Partial<PromoItem>) => void;
}) {
  const [activeModel, setActiveModel] = useState<string>(MODEL_GALLERIES[0].key);
  const [galleries, setGalleries] = useState<Record<string, GalleryImage[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      const result: Record<string, GalleryImage[]> = {};
      for (const m of MODEL_GALLERIES) {
        try {
          const section = await getSection(m.pageId, "Model Details");
          // Pull gallery images regardless of language (URLs are language-agnostic)
          const en = getLocalizedContent(section, "en");
          const imgs: any[] = en?.galleryImages || [];
          result[m.key] = imgs
            .filter((x) => x && x.url)
            .map((x, i) => ({ id: x.id || `${m.key}-${i}`, url: x.url }));
        } catch {
          result[m.key] = [];
        }
      }
      if (mounted) {
        setGalleries(result);
        setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const assign = (slot: 1 | 2, url: string) => {
    updatePromo(promo.id, slot === 1 ? { imageOneUrl: url } : { imageTwoUrl: url });
  };

  const images = galleries[activeModel] || [];

  return (
    <div className="mt-4 pt-4 border-t border-[#2a3142] space-y-3">
      <div>
        <p className="text-white/80 text-xs uppercase tracking-wider">Modal Images (optional)</p>
        <p className="text-white/40 text-[11px] mt-0.5">
          Pick up to two stock-model photos to show side-by-side in the popup. Display only — no links.
        </p>
      </div>

      {/* Selected slots */}
      <div className="grid grid-cols-2 gap-3">
        {([1, 2] as const).map((slot) => {
          const url = slot === 1 ? promo.imageOneUrl : promo.imageTwoUrl;
          return (
            <div key={slot} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-white/50 uppercase tracking-wider">Image {slot}</span>
                {url && (
                  <button
                    type="button"
                    onClick={() => assign(slot, "")}
                    className="text-[10px] text-red-400 hover:text-red-300"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#0f1421] border border-[#2a3142] flex items-center justify-center">
                {url ? (
                  <img src={url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-white/25 text-[11px]">Empty</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Model tabs */}
      <div className="flex gap-2">
        {MODEL_GALLERIES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setActiveModel(m.key)}
            className={`px-3 py-1.5 rounded-md text-xs transition-colors ${
              activeModel === m.key
                ? "bg-[#4f46e5] text-white"
                : "bg-[#0f1421] text-white/50 hover:text-white border border-[#2a3142]"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Gallery grid */}
      {loading ? (
        <div className="flex items-center gap-2 text-white/40 text-xs py-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading galleries…
        </div>
      ) : images.length === 0 ? (
        <p className="text-white/40 text-xs py-4">No images found in this gallery.</p>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-56 overflow-y-auto p-1">
          {images.map((img) => {
            const inSlot1 = promo.imageOneUrl === img.url;
            const inSlot2 = promo.imageTwoUrl === img.url;
            return (
              <div
                key={img.id}
                className={`relative group rounded-md overflow-hidden border ${
                  inSlot1 || inSlot2 ? "border-[#4f46e5]" : "border-[#2a3142]"
                }`}
              >
                <div className="aspect-square bg-[#0f1421]">
                  <img src={img.url} alt="" className="w-full h-full object-cover" loading="lazy" />
                </div>
                {(inSlot1 || inSlot2) && (
                  <span className="absolute top-1 left-1 text-[9px] bg-[#4f46e5] text-white rounded px-1 py-0.5">
                    {inSlot1 ? "1" : "2"}
                  </span>
                )}
                {/* Hover assign buttons */}
                <div className="absolute inset-x-0 bottom-0 flex opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => assign(1, img.url)}
                    className="flex-1 bg-black/70 hover:bg-[#4f46e5] text-white text-[10px] py-1"
                    title="Set as Image 1"
                  >
                    1
                  </button>
                  <button
                    type="button"
                    onClick={() => assign(2, img.url)}
                    className="flex-1 bg-black/70 hover:bg-[#4f46e5] text-white text-[10px] py-1 border-l border-white/10"
                    title="Set as Image 2"
                  >
                    2
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Single-image gallery picker — pick one image from a specific model's gallery
// ──────────────────────────────────────────────────────────────────────────────

function ModelImageField({
  label,
  pageId,
  value,
  onChange,
}: {
  label: string;
  pageId: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const section = await getSection(pageId, "Model Details");
        const en = getLocalizedContent(section, "en");
        const imgs: any[] = en?.galleryImages || [];
        if (mounted) {
          setImages(imgs.filter((x) => x && x.url).map((x, i) => ({ id: x.id || `${pageId}-${i}`, url: x.url })));
        }
      } catch {
        if (mounted) setImages([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [pageId]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs text-white/60 uppercase tracking-wider">{label}</label>
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-[10px] text-red-400 hover:text-red-300">
            Clear
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="w-24 h-[72px] rounded-lg overflow-hidden bg-[#0f1421] border border-[#2a3142] flex items-center justify-center flex-shrink-0">
          {value ? (
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-white/25 text-[10px] text-center px-1">First gallery image</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="px-3 py-2 bg-[#0f1421] hover:bg-[#161c2b] border border-[#2a3142] rounded-lg text-white/70 text-xs transition-colors"
        >
          {open ? "Close gallery" : "Choose from gallery"}
        </button>
      </div>

      {open && (
        loading ? (
          <div className="flex items-center gap-2 text-white/40 text-xs py-3">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading gallery…
          </div>
        ) : images.length === 0 ? (
          <p className="text-white/40 text-xs py-3">No images found in this gallery.</p>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto p-1">
            {images.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => { onChange(img.url); setOpen(false); }}
                className={`relative rounded-md overflow-hidden border aspect-square bg-[#0f1421] ${
                  value === img.url ? "border-[#4f46e5] ring-1 ring-[#4f46e5]" : "border-[#2a3142] hover:border-[#4a5568]"
                }`}
              >
                <img src={img.url} alt="" className="w-full h-full object-cover" loading="lazy" />
                {value === img.url && (
                  <span className="absolute top-1 left-1 text-[9px] bg-[#4f46e5] text-white rounded px-1">✓</span>
                )}
              </button>
            ))}
          </div>
        )
      )}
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
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`px-2 py-1 uppercase tracking-wider transition-colors ${lang === l ? 'bg-[#2f8f6f] text-white' : 'text-white/50 hover:text-white'}`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-gradient-to-br from-gray-700 to-gray-900 rounded-xl p-4 flex justify-center">
        <div className="w-full max-w-[400px] bg-white rounded-[18px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.4)] p-6 text-black relative">
          <button
            type="button"
            disabled
            className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-black/40"
            aria-hidden
          >
            ✕
          </button>
          <div className="flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-[#e8f5f0] flex items-center justify-center mb-3">
              <span className="text-[#2f8f6f]" style={{ fontSize: 18 }}>☀</span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.15, color: '#0a0a0a' }}>
              {headline || <span className="text-black/30 italic">Headline</span>}
            </h2>
            <p className="mt-1.5 text-black/80" style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.35 }}>
              {sub || <span className="text-black/30 italic">Sub-headline</span>}
            </p>
            {tagline && (
              <p className="mt-3 italic text-[#2f8f6f]" style={{ fontSize: 15, lineHeight: 1.35 }}>
                “{tagline}”
              </p>
            )}
            {body && (
              <p className="mt-3 text-black/70" style={{ fontSize: 12.5, lineHeight: 1.55 }}>
                {body}
              </p>
            )}
            {(promo.imageOneUrl || promo.imageTwoUrl) && (
              <div className="w-full mt-3 grid grid-cols-2 gap-2">
                {[promo.imageOneUrl, promo.imageTwoUrl].map((url, i) =>
                  url ? (
                    <div key={i} className="aspect-[4/3] overflow-hidden rounded-[10px] bg-[#f1f1f0]">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div key={i} />
                  )
                )}
              </div>
            )}
            <div className="w-full mt-4 flex flex-col gap-2">
              <div
                className="w-full rounded-[10px] bg-[#2f8f6f] text-white text-center"
                style={{ fontSize: 13, fontWeight: 700, padding: '9px 16px' }}
              >
                {primary || 'Primary Button'}
              </div>
              <div
                className="w-full rounded-[10px] bg-[#f1f1f0] text-black/80 text-center"
                style={{ fontSize: 13, padding: '9px 16px' }}
              >
                {secondary || 'Secondary Button'}
              </div>
            </div>
            {footer && (
              <p className="mt-3 uppercase text-black/45" style={{ fontSize: 10, letterSpacing: '0.04em' }}>
                {footer}
              </p>
            )}
          </div>
        </div>
      </div>
      <p className="text-[10px] text-white/40 mt-2 text-center">
        Note: the visitor modal does <strong>not</strong> show a logo. The logo is added automatically only in broadcast emails.
      </p>
    </div>
  );
}