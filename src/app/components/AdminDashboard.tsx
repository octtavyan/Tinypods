import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { supabase } from "../utils/supabase/client";
import { getPages, type Page } from "../utils/cms-data";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { API_URL } from "../utils/api-url";
import { kvGetByPrefix, kvSet, isEdgeFunctionDown } from "../utils/supabase-direct";
import { AdminNavigation } from "./AdminNavigation";
import { CacheTestPanel } from "./CacheTestPanel";
import { ModelsManager } from "./ModelsManager";
import { useModels } from "../contexts/ModelsContext";
import { toast } from "sonner@2.0.3";
import { forceClearCache, getAppVersion } from "../utils/cache-version";
import { forceClearCMSCache } from "../utils/cms-data";
import { exportFullBackup, downloadBackup, importBackup, validateBackup, getCurrentHeroImageUrl } from "../utils/backup";
import { Download, Upload, Image, Copy, CheckCircle2 } from "lucide-react";

interface AdminDashboardProps {
  onLogout: () => void;
  onEditPage: (pageId: string) => void;
  onViewWebsite?: () => void;
  onViewLeads?: () => void;
  onViewSettings?: () => void;
}

export function AdminDashboard({ onLogout, onEditPage, onViewWebsite, onViewLeads, onViewSettings }: AdminDashboardProps) {
  const { models } = useModels();
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [newLeadsCount, setNewLeadsCount] = useState(0);
  const [initializing, setInitializing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(null);
  const [heroUrlCopied, setHeroUrlCopied] = useState(false);
  const [loadingHeroUrl, setLoadingHeroUrl] = useState(false);

  useEffect(() => {
    loadPages();
    fetchNewLeadsCount();
    
    // Set up interval to refresh new leads count every 30 seconds
    const intervalId = setInterval(() => {
      fetchNewLeadsCount();
    }, 30000);
    
    return () => clearInterval(intervalId);
  }, []);

  const loadPages = async () => {
    setLoading(true);
    const pagesData = await getPages();
    setPages(pagesData);
    setLoading(false);
  };

  const initializeCMS = async () => {
    setInitializing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        toast.error("Not authenticated");
        setInitializing(false);
        return;
      }

      const response = await fetch(`${API_URL}/initialize`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        toast.success("CMS initialized successfully!");
        await loadPages();
      } else {
        const error = await response.json();
        toast.error(error.message || "Failed to initialize CMS");
      }
    } catch (error) {
      toast.error("Failed to initialize CMS");
    } finally {
      setInitializing(false);
    }
  };

  const fetchNewLeadsCount = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      // Try Edge Function first (skip if known down)
      if (!isEdgeFunctionDown()) {
        try {
          const response = await fetch(
            `${API_URL}/leads`,
            {
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();
            const newLeads = (data.leads || []).filter((lead: any) => lead.status === 'new');
            setNewLeadsCount(newLeads.length);
            return;
          }
        } catch (e) { /* fall through to direct DB */ }
      }

      // Fallback: direct DB
      const rows = await kvGetByPrefix("lead:");
      const newLeads = rows.filter((r: any) => r.value?.status === 'new');
      setNewLeadsCount(newLeads.length);
    } catch (error) {
      // Silent fail
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onLogout();
  };

  const forceCacheClear = async () => {
    const newCacheVersion = Date.now().toString();
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        toast.error("Not authenticated");
        return;
      }

      // Write cache version directly to DB (works even when Edge Function is down)
      await kvSet("content:version", newCacheVersion);

      // Also try Edge Function (best effort)
      if (!isEdgeFunctionDown()) {
        try {
          await fetch(
            `${API_URL}/cache/version`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${session.access_token}`,
              },
              body: JSON.stringify({ version: newCacheVersion }),
            }
          );
        } catch (e) { /* Edge Function unavailable, direct DB write already done */ }
      }
      
      // Clear local in-memory + localStorage cache so admin sees fresh content immediately
      forceClearCMSCache();
      
      toast.success("Cache cleared for all users! Content will refresh on next page load.", {
        duration: 5000,
      });
      
      // Reload pages to show fresh data in admin
      loadPages();
    } catch (cacheErr) {
      toast.error("Failed to clear cache - please try again");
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
    } catch (error) {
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

      // Clear caches and reload
      forceClearCMSCache();
      await kvSet("content:version", Date.now().toString());
      loadPages();
    } catch (error) {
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
      if (url) {
        setHeroImageUrl(url);
      } else {
        toast.error("No hero image found in CMS — upload one in Landing Page → Hero Section");
      }
    } catch {
      toast.error("Failed to retrieve hero image URL");
    } finally {
      setLoadingHeroUrl(false);
    }
  };

  const handleCopyHeroUrl = () => {
    if (heroImageUrl) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = heroImageUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setHeroUrlCopied(true);
        toast.success("Copied! Paste into HARDCODED_HERO_IMAGE in LandingPage.tsx & ResourceHints.tsx", { duration: 6000 });
        setTimeout(() => setHeroUrlCopied(false), 3000);
      } catch {
        toast.error("Copy failed — please select and copy the URL manually");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#060606] p-4 sm:p-8">
      <div className="max-w-[1400px] mx-auto">
        {/* Header with Logo and Actions */}
        <AdminNavigation
          onViewWebsite={onViewWebsite || (() => {})}
          onViewDashboard={() => {}} // Already on dashboard
          onViewLeads={onViewLeads || (() => {})}
          onViewSettings={onViewSettings || (() => {})}
          onRefresh={loadPages}
          onLogout={handleLogout}
          onClearCache={forceCacheClear}
          newLeadsCount={newLeadsCount}
          isRefreshing={loading}
          activeView="dashboard"
        />

        {/* Title and Description */}
        <div className="mb-6">
          <h1 className="text-white mb-2">
            Content Management System
          </h1>
          <p className="text-[#888888]">
            Manage your website pages and content
            {pages.length > 0 && (
              <span className="ml-2 text-green-500">✅ {pages.length} pages loaded</span>
            )}
          </p>
        </div>

        {/* Models Manager — folder grouping all model pages (open by default) */}
        <ModelsManager onEditPage={onEditPage} onModelsChanged={loadPages} />

        {/* Pages Table (model detail pages are shown inside the Models folder above) */}
        <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 overflow-hidden mb-8">
          {pages.length === 0 && !loading ? (
            <div className="p-12 text-center">
                <div className="mb-4">
                  <svg className="w-16 h-16 mx-auto text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-xl text-white mb-2">No Pages Found</h3>
                <p className="text-gray-400 mb-6">
                  Initialize the CMS to create default pages and sections
                </p>
                <Button 
                  onClick={initializeCMS} 
                  disabled={initializing}
                  size="lg"
                >
                  {initializing ? "Initializing..." : "Initialize CMS"}
                </Button>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Page Title</th>
                  <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Slug</th>
                  <th className="text-right px-6 py-4 text-sm font-medium text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pages.filter((page) => !models.some((m) => m.id === page.id)).map((page) => (
                  <tr key={page.id} className="border-b border-gray-800 last:border-0 hover:bg-gray-900/50 transition-colors">
                    <td className="px-6 py-4 text-white">{page.title}</td>
                    <td className="px-6 py-4 text-[#888888] text-sm">/{page.slug}</td>
                    <td className="px-6 py-4 text-right">
                      <Button onClick={() => onEditPage(page.id)} size="sm">
                        Edit Page
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Cache Test Panel */}
        <CacheTestPanel />

        {/* Backup & Restore Panel */}
        <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 p-6 mb-8 mt-8">
          <div className="flex items-center gap-3 mb-4">
            <Download className="w-5 h-5 text-[#818cf8]" />
            <h2 className="text-white">Backup & Restore</h2>
          </div>
          <p className="text-[#888888] text-sm mb-5">
            Export a full snapshot of all CMS content, settings, leads, and configuration. Restore from a previous backup to roll back changes.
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

        {/* Hero Image Fallback Panel */}
        <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Image className="w-5 h-5 text-[#818cf8]" />
            <h2 className="text-white">Hero Image Fallback URL</h2>
          </div>
          <p className="text-[#888888] text-sm mb-5">
            The hero image can be hardcoded in the source code so first-time visitors see it instantly without waiting for the CMS fetch.
            Click below to retrieve the current hero image URL from the database, then copy it into <code className="text-[#818cf8] bg-white/5 px-1 rounded">HARDCODED_HERO_IMAGE</code> in <code className="text-[#818cf8] bg-white/5 px-1 rounded">LandingPage.tsx</code> and <code className="text-[#818cf8] bg-white/5 px-1 rounded">ResourceHints.tsx</code>.
          </p>
          <div className="flex flex-wrap gap-4 items-start">
            <button
              onClick={handleGetHeroImageUrl}
              disabled={loadingHeroUrl}
              className="flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 disabled:bg-white/5 rounded-lg text-white text-sm transition-colors"
            >
              <Image className="w-4 h-4" />
              {loadingHeroUrl ? "Looking up..." : "Get Current Hero URL"}
            </button>
          </div>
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
              <div className="mt-3 p-3 bg-[#1e3a5f]/20 border border-[#2563eb]/30 rounded">
                <p className="text-xs text-white/60 leading-relaxed">
                  After copying, paste into these two files and redeploy:
                </p>
                <ul className="text-xs text-white/50 mt-1 space-y-1 list-disc list-inside">
                  <li><code className="text-[#818cf8]">components/LandingPage.tsx</code> — <code className="text-[#818cf8]">HARDCODED_HERO_IMAGE</code> constant</li>
                  <li><code className="text-[#818cf8]">components/ResourceHints.tsx</code> — <code className="text-[#818cf8]">HARDCODED_HERO_IMAGE</code> constant</li>
                </ul>
              </div>
              {/* Preview thumbnail */}
              <div className="mt-3">
                <img 
                  src={heroImageUrl} 
                  alt="Current hero preview" 
                  className="w-full max-w-[400px] h-auto rounded border border-[#2a3142] object-cover"
                  style={{ maxHeight: '200px' }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}