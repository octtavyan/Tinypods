import { useState } from "react";
import { Download, Upload, Image as ImageIcon, Copy, CheckCircle2 } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { kvSet } from "../utils/supabase-direct";
import { forceClearCMSCache } from "../utils/cms-data";
import {
  exportFullBackup,
  downloadBackup,
  importBackup,
  validateBackup,
  getCurrentHeroImageUrl,
} from "../utils/backup";
import { CacheTestPanel } from "./CacheTestPanel";
import { applyContentUpdate } from "../utils/contentUpdate";
import { fillMissingRomanian } from "../utils/fillMissingRo";
import { applyPricingAmendment } from "../utils/pricingAmendment";

/**
 * Maintenance / developer tools: full backup & restore, the hero-image fallback
 * URL helper, and the cache diagnostics panel. Lives inside Site Settings so the
 * dashboard stays focused on content (pages, models, leads).
 */
export function MaintenancePanel({ onDataChanged }: { onDataChanged?: () => void }) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(null);
  const [heroUrlCopied, setHeroUrlCopied] = useState(false);
  const [loadingHeroUrl, setLoadingHeroUrl] = useState(false);

  const [updating, setUpdating] = useState(false);
  const handleContentUpdate = async () => {
    if (!window.confirm("Apply the corrected model dimensions, evidence-based claims, FAQ additions and SEO defaults to the live content?\n\nAffected keys are backed up first. Images, prices, slugs and leads are not touched.")) return;
    setUpdating(true);
    try {
      const r = await applyContentUpdate();
      if (r.ok) {
        toast.success(`Content updated (${r.changed.length} items). Backup: ${r.backupKey}`, { duration: 8000 });
        onDataChanged?.();
      } else {
        toast.error(r.error || "Content update failed");
      }
    } catch (e) {
      toast.error("Content update failed — check console");
      console.error(e);
    } finally {
      setUpdating(false);
    }
  };

  const [pricing, setPricing] = useState(false);
  const [pricingReport, setPricingReport] = useState<string>("");
  const handlePricing = async () => {
    if (!window.confirm("Apply the owner-approved Turnkey prices (Bunkie EUR 28,000, Black Star EUR 45,000, Nova EUR 49,000, gross, VAT included 21%) to the three model detail records? Base structure is switched off. A backup is saved first and the saved values are read back.")) return;
    setPricing(true); setPricingReport("");
    try {
      const r = await applyPricingAmendment();
      setPricingReport(JSON.stringify(r, null, 2));
      if (r.ok) toast.success(`Pricing applied and verified. Backup: ${r.backupKey}${r.blocked.length ? ` (price hidden until inclusions are entered: ${r.blocked.join(", ")})` : ""}`, { duration: 9000 });
      else toast.error(r.error || "Pricing update failed");
      onDataChanged?.();
    } catch (e) {
      toast.error("Pricing update failed - check console"); console.error(e);
    } finally { setPricing(false); }
  };

  const [filling, setFilling] = useState(false);
  const handleFillRo = async () => {
    if (!window.confirm("Scan all CMS sections, models and site settings and automatically translate any missing Romanian text from English? Existing Romanian is never overwritten. A backup is saved first.")) return;
    setFilling(true);
    try {
      const r = await fillMissingRomanian();
      if (r.ok && r.translated > 0) {
        toast.success(`Filled ${r.translated} Romanian fields in ${r.sections.length} records${r.remaining ? ` (${r.remaining} still missing)` : ""}. Backup: ${r.backupKey}`, { duration: 9000 });
        onDataChanged?.();
      } else if (r.ok) {
        toast.success("Nothing to translate: Romanian is complete.");
      } else {
        toast.error(r.error || "Romanian fill failed");
      }
    } catch (e) {
      toast.error("Romanian fill failed — check console");
      console.error(e);
    } finally {
      setFilling(false);
    }
  };

  const handleExportBackup = async () => {
    setExporting(true);
    try {
      const backup = await exportFullBackup();
      if (backup) {
        downloadBackup(backup);
        toast.success(`Backup exported: ${backup.totalKeys} keys saved`, { duration: 5000 });
      } else {
        toast.error("Failed to export backup — check console for errors");
      }
    } catch {
      toast.error("Failed to export backup");
    } finally {
      setExporting(false);
    }
  };

  const handleImportBackup = async (file: File) => {
    setImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!validateBackup(data)) {
        toast.error("Invalid backup file format");
        setImporting(false);
        return;
      }

      const confirmed = window.confirm(
        `This will overwrite ${data.totalKeys} keys from a backup taken on ${new Date(data.exportedAt).toLocaleString()}.\n\nThis action cannot be undone. Continue?`
      );
      if (!confirmed) {
        setImporting(false);
        return;
      }

      const { success, failed } = await importBackup(data);
      if (failed === 0) {
        toast.success(`Backup restored: ${success} keys imported successfully`, { duration: 5000 });
      } else {
        toast.warning(`Import partial: ${success} succeeded, ${failed} failed`);
      }

      forceClearCMSCache();
      await kvSet("content:version", Date.now().toString());
      onDataChanged?.();
    } catch {
      toast.error("Failed to parse backup file — is it valid JSON?");
    } finally {
      setImporting(false);
    }
  };

  const handleGetHeroImageUrl = async () => {
    setLoadingHeroUrl(true);
    setHeroUrlCopied(false);
    try {
      const url = await getCurrentHeroImageUrl();
      if (url) setHeroImageUrl(url);
      else toast.error("No hero image found in CMS — upload one in Landing Page → Hero Section");
    } catch {
      toast.error("Failed to retrieve hero image URL");
    } finally {
      setLoadingHeroUrl(false);
    }
  };

  const handleCopyHeroUrl = () => {
    if (!heroImageUrl) return;
    try {
      const textarea = document.createElement("textarea");
      textarea.value = heroImageUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setHeroUrlCopied(true);
      toast.success("Copied! Paste into HARDCODED_HERO_IMAGE in LandingPage.tsx & ResourceHints.tsx", { duration: 6000 });
      setTimeout(() => setHeroUrlCopied(false), 3000);
    } catch {
      toast.error("Copy failed — please select and copy the URL manually");
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white/5 border border-white/10 rounded-xl p-6">
        <h3 className="text-white mb-1">Apply TinyPods content update</h3>
        <p className="text-white/40 text-sm mb-5">
          Writes the corrected dimensions (Bunkie 19.2 m², Black Star 24 m², Nova 32 m² external footprint),
          replaces unsupported claims, adds size/insulation/window FAQs and updates SEO defaults, in EN and RO.
          Affected keys are backed up first (backup:content-update:*). Safe to run more than once.
        </p>
        <button
          onClick={handleContentUpdate}
          disabled={updating}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] disabled:bg-[#4f46e5]/50 rounded-lg text-white text-sm transition-colors"
        >
          <CheckCircle2 className="w-4 h-4" />
          {updating ? "Applying..." : "Apply content update"}
        </button>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-xl p-6">
        <h3 className="text-white mb-1">Apply Turnkey pricing (owner amendment)</h3>
        <p className="text-white/40 text-sm mb-5">
          Sets the single public configuration, Turnkey, for Bunkie (EUR 28,000), Black Star (EUR 45,000) and Nova (EUR 49,000), gross with VAT included at 21%.
          Base structure is switched off and unpublished. Inclusion lists are never created or changed: a model whose Turnkey list is empty keeps showing "Request a quote".
          Free-text technical specifications stay unpublished. A backup (backup:pricing-amendment:*) is saved first and every value is read back and verified.
        </p>
        <button onClick={handlePricing} disabled={pricing} className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] disabled:bg-[#4f46e5]/50 rounded-lg text-white text-sm transition-colors">
          <CheckCircle2 className="w-4 h-4" />
          {pricing ? "Applying..." : "Apply Turnkey pricing"}
        </button>
        {pricingReport && <pre className="mt-4 max-h-64 overflow-auto text-xs text-white/70 bg-black/30 rounded p-3">{pricingReport}</pre>}
      </div>

      <div className="bg-white/5 border border-white/10 rounded-xl p-6">
        <h3 className="text-white mb-1">Fill missing Romanian</h3>
        <p className="text-white/40 text-sm mb-5">
          Scans every CMS section, the models registry and site settings. Any English text without a Romanian version is
          translated from the reviewed dictionary, or by Claude if an API key is configured. Existing Romanian is never overwritten. A backup (backup:fill-ro:*) is saved first.
          Review the generated Romanian afterwards.
        </p>
        <button
          onClick={handleFillRo}
          disabled={filling}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] disabled:bg-[#4f46e5]/50 rounded-lg text-white text-sm transition-colors"
        >
          <CheckCircle2 className="w-4 h-4" />
          {filling ? "Translating..." : "Fill missing Romanian"}
        </button>
      </div>

      <div>
        <div className="flex items-center gap-3 mb-2">
          <Download className="w-5 h-5 text-[#818cf8]" />
          <h2 className="text-white">Backup &amp; Restore</h2>
        </div>
        <p className="text-white/40 text-sm mb-5">
          Export a full snapshot of all CMS content, settings, leads, and configuration. Restore from a
          previous backup to roll back changes.
        </p>
        <div className="flex flex-wrap gap-4">
          <button
            onClick={handleExportBackup}
            disabled={exporting}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] disabled:bg-[#4f46e5]/50 rounded-lg text-white text-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            {exporting ? "Exporting..." : "Download Full Backup"}
          </button>
          <label className="flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm transition-colors cursor-pointer">
            <Upload className="w-4 h-4" />
            {importing ? "Importing..." : "Import Backup"}
            <input
              type="file"
              accept=".json"
              className="hidden"
              disabled={importing}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportBackup(file);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>

      <div className="border-t border-[#2a3142] pt-6">
        <div className="flex items-center gap-3 mb-2">
          <ImageIcon className="w-5 h-5 text-[#818cf8]" />
          <h2 className="text-white">Hero Image Fallback URL</h2>
        </div>
        <p className="text-white/40 text-sm mb-5">
          The hero image can be hardcoded in the source so first-time visitors see it instantly. Retrieve
          the current URL from the database, then paste it into <code className="text-[#818cf8] bg-white/5 px-1 rounded">HARDCODED_HERO_IMAGE</code> in
          <code className="text-[#818cf8] bg-white/5 px-1 rounded">LandingPage.tsx</code> and <code className="text-[#818cf8] bg-white/5 px-1 rounded">ResourceHints.tsx</code>.
        </p>
        <button
          onClick={handleGetHeroImageUrl}
          disabled={loadingHeroUrl}
          className="flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 disabled:bg-white/5 rounded-lg text-white text-sm transition-colors"
        >
          <ImageIcon className="w-4 h-4" />
          {loadingHeroUrl ? "Looking up..." : "Get Current Hero URL"}
        </button>
        {heroImageUrl && (
          <div className="mt-4 bg-black/50 border border-[#2a3142] rounded-lg p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-xs text-white/50 uppercase tracking-wider">Current Hero Image URL</span>
              <button
                onClick={handleCopyHeroUrl}
                className="flex items-center gap-1.5 px-3 py-1 bg-[#4f46e5] hover:bg-[#4338ca] rounded text-white text-xs transition-colors"
              >
                {heroUrlCopied ? <CheckCircle2 className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {heroUrlCopied ? "Copied!" : "Copy URL"}
              </button>
            </div>
            <code className="text-[#22c55e] text-xs break-all block">{heroImageUrl}</code>
            <div className="mt-3">
              <img
                src={heroImageUrl}
                alt="Current hero preview"
                className="w-full max-w-[400px] h-auto rounded border border-[#2a3142] object-cover"
                style={{ maxHeight: "200px" }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-[#2a3142] pt-6">
        <CacheTestPanel />
      </div>
    </div>
  );
}
