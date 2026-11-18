import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { supabase } from "../utils/supabase/client";
import { getPages, type Page } from "../utils/cms-data";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { API_URL } from "../utils/api-url";
import { kvGetByPrefix, kvSet, isEdgeFunctionDown } from "../utils/supabase-direct";
import { AdminNavigation } from "./AdminNavigation";
import { ModelsManager } from "./ModelsManager";
import { LandingContentEditor } from "./LandingContentEditor";
import { useModels } from "../contexts/ModelsContext";
import { toast } from "sonner@2.0.3";
import { forceClearCMSCache } from "../utils/cms-data";
import { Mail, ArrowRight } from "lucide-react";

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
  const [totalLeadsCount, setTotalLeadsCount] = useState(0);
  const [initializing, setInitializing] = useState(false);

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
            const allLeads = data.leads || [];
            setTotalLeadsCount(allLeads.length);
            setNewLeadsCount(allLeads.filter((lead: any) => lead.status === 'new').length);
            return;
          }
        } catch (e) { /* fall through to direct DB */ }
      }

      // Fallback: direct DB
      const rows = await kvGetByPrefix("lead:");
      setTotalLeadsCount(rows.length);
      setNewLeadsCount(rows.filter((r: any) => r.value?.status === 'new').length);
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

        {/* Leads summary — top of the dashboard: quick pulse + jump to management */}
        <button
          onClick={() => (onViewLeads || (() => {}))()}
          className="w-full text-left bg-[#1a1a1a] rounded-lg border border-gray-800 hover:border-[#FE4747]/40 p-6 mb-8 transition-colors group"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-11 h-11 rounded-lg bg-[#FE4747]/10 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-[#FE4747]" />
                </div>
                {newLeadsCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
                    {newLeadsCount}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-white">Leads</h2>
                <p className="text-[#888888] text-sm">
                  {totalLeadsCount} total
                  {newLeadsCount > 0
                    ? ` · ${newLeadsCount} new & unread`
                    : " · all caught up"}
                </p>
              </div>
            </div>
            <span className="flex items-center gap-2 text-sm text-white/60 group-hover:text-white transition-colors">
              Manage leads
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </button>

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

        {/* Landing content tools — Forms + Promo Modal (grouped, they depend on each other) */}
        <LandingContentEditor />
      </div>
    </div>
  );
}