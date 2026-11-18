import { useState, useEffect } from "react";
import { ArrowLeft, Save, Globe, Phone, MapPin, Share2, MessageCircle, BarChart3, Search, Building2, FileText, Megaphone } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { AdminNavigation } from "./AdminNavigation";
import { useSiteSettings, DEFAULT_SETTINGS, makeEmptyPromo, getAllPromos, type SiteSettings, type PromoItem } from "../contexts/SiteSettingsContext";
import { Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "../utils/supabase/client";
import { forceClearCMSCache } from "../utils/cms-data";
import { kvSet, isEdgeFunctionDown } from "../utils/supabase-direct";
import { API_URL } from "../utils/api-url";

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
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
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
            <div className="w-full mt-4 flex flex-col gap-2">
              <div
                className="w-full rounded-[10px] bg-[#2f8f6f] text-white text-center"
                style={{ fontSize: 13, fontWeight: 700, padding: '12px 16px' }}
              >
                {primary || 'Primary Button'}
              </div>
              <div
                className="w-full rounded-[10px] bg-[#f1f1f0] text-black/80 text-center"
                style={{ fontSize: 13, padding: '12px 16px' }}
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