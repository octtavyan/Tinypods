import { useState, useEffect } from 'react';
import { Trash2, Mail, ChevronDown, ChevronUp, CheckCircle, XCircle, Activity, Send, RefreshCw, StickyNote, Save, MessageSquare } from 'lucide-react';
import { Button } from './ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { publicAnonKey } from '../utils/supabase/info';
import { API_URL } from '../utils/api-url';
import { supabase } from '../utils/supabase/client';
import { kvGetByPrefix, kvGet, kvSet, kvDelete } from '../utils/supabase-direct';
import { AdminNavigation } from './AdminNavigation';
import { forceClearCMSCache } from '../utils/cms-data';
import { toast } from "sonner@2.0.3";
import { runEmailDiagnostics, getEmailDiagnosticLogs } from '../utils/send-email';
import { BroadcastMessageModal } from './BroadcastMessageModal';

// ── Lead status ──────────────────────────────────────────────────
type LeadStatus = 'new' | 'attempted' | 'contacted' | 'qualified' | 'won' | 'lost';

// Display order + labels for the status dropdown.
const STATUS_OPTIONS: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'attempted', label: 'Attempted Contact' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified / In Progress' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
];

// Maps legacy stored values to the current status keys (read-time migration).
function normalizeStatus(status: string | undefined): LeadStatus {
  switch (status) {
    case 'maybe':
      return 'qualified'; // old "Maybe" → "Qualified / In Progress"
    case 'win':
      return 'won';
    case 'new':
    case 'attempted':
    case 'contacted':
    case 'qualified':
    case 'won':
    case 'lost':
      return status;
    default:
      return 'new';
  }
}

function normalizeLead(lead: Lead): Lead {
  return { ...lead, status: normalizeStatus(lead.status) };
}

interface Lead {
  language?: string;
  attribution?: {last?: Record<string,unknown>,first?: Record<string,unknown>};
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  additionalInfo: string;
  modelName: string;
  configuration: string; // Format: "ConfigName - Price (VAT included)"
  submittedAt: string;
  emailSent: boolean;
  status: LeadStatus;
  notes?: string;
  notesUpdatedAt?: string;
  optedOut?: boolean;
  optedOutAt?: string;
}

// Helper function to parse configuration string
const parseConfiguration = (config: string) => {
  // Format is like "Turnkey - €28,000 (VAT included)"
  const match = config.match(/^(.+?)\s*-\s*(.+)$/);
  if (match) {
    return {
      configName: match[1].trim(),
      price: match[2].trim()
    };
  }
  return {
    configName: config,
    price: 'N/A'
  };
};

interface LeadsManagementProps {
  onBack: () => void;
  onViewWebsite: () => void;
  onLogout: () => void;
}

export function LeadsManagement({ onBack, onViewWebsite, onLogout }: LeadsManagementProps) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [expandedLeads, setExpandedLeads] = useState<Set<string>>(new Set());
  const [isCreatingTestLead, setIsCreatingTestLead] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagResults, setDiagResults] = useState<any>(null);
  const [retryingEmail, setRetryingEmail] = useState<string | null>(null);
  const [sendingWhatsapp, setSendingWhatsapp] = useState<string | null>(null);
  const [broadcastOpen, setBroadcastOpen] = useState(false);

  // Calculate new leads count
  const newLeadsCount = leads.filter(lead => lead.status === 'new').length;

  const runDiagnostics = async () => {
    setDiagRunning(true);
    try {
      const results = await runEmailDiagnostics();
      setDiagResults(results);
      if (results.sendTestEmail.ok) {
        toast.success('All diagnostics passed! Test email sent.');
      } else if (!results.healthCheck.ok) {
        toast.error('Edge Function is not reachable (404). It needs to be deployed.');
      } else {
        toast.error('Edge Function is reachable but email send failed. Check details below.');
      }
    } catch (err) {
      toast.error('Diagnostics failed: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setDiagRunning(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      setError(null);
      setIsLoading(true);

      // Get the current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        setError('Please log in to view leads');
        setIsLoading(false);
        return;
      }

      // Try Edge Function first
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
          setLeads((data.leads || []).map(normalizeLead));
          return;
        }
      } catch (edgeErr) {
        // Edge Function unavailable, falling back to direct DB
      }

      // Fallback: Direct DB query
      const rows = await kvGetByPrefix('lead:');
      const leadsData = rows
        .map(r => normalizeLead(r.value as Lead))
        .sort((a, b) => {
          const dateA = new Date(a.submittedAt).getTime();
          const dateB = new Date(b.submittedAt).getTime();
          return dateB - dateA;
        });
      
      setLeads(leadsData);
    } catch (err) {
      console.error('[LeadsManagement] Error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load leads');
    } finally {
      setIsLoading(false);
    }
  };

  const createTestLead = async () => {
    try {
      setIsCreatingTestLead(true);
      
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        toast.error('Please log in to create test leads');
        return;
      }

      // Try Edge Function first
      try {
        const response = await fetch(
          `${API_URL}/leads/test`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
            },
          }
        );

        if (response.ok) {
          toast.success('Test lead created successfully!');
          await fetchLeads();
          return;
        }
      } catch (edgeErr) {
        // Edge Function unavailable for test lead, using direct DB
      }

      // Fallback: Create test lead directly in DB
      const leadId = `lead:${Date.now()}-${Math.random().toString(36).substring(7)}`;
      const testLead = {
        id: leadId,
        name: 'Test Customer',
        email: 'test@example.com',
        phone: '+40 123 456 789',
        location: 'Bucharest, Romania',
        additionalInfo: 'This is a test lead created from the admin panel.',
        modelName: 'Black Star',
        configuration: 'Turnkey - €28,000 (VAT included)',
        submittedAt: new Date().toISOString(),
        emailSent: false,
        status: 'new' as const,
      };

      const success = await kvSet(leadId, testLead);
      if (success) {
        toast.success('Test lead created successfully (via direct DB)!');
        await fetchLeads();
      } else {
        toast.error('Failed to create test lead');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create test lead');
    } finally {
      setIsCreatingTestLead(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) {
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Try Edge Function first
      try {
        const response = await fetch(
          `${API_URL}/leads/${id}`,
          {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
            },
          }
        );

        if (response.ok) {
          setLeads(leads.filter(lead => lead.id !== id));
          return;
        }
      } catch (edgeErr) {
        // Edge Function unavailable for delete, using direct DB
      }

      // Fallback: Delete directly from DB
      const success = await kvDelete(id);
      if (success) {
        setLeads(leads.filter(lead => lead.id !== id));
      } else {
        throw new Error('Failed to delete lead from database');
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete lead');
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Try Edge Function first
      try {
        const response = await fetch(
          `${API_URL}/leads/${id}/status`,
          {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: newStatus }),
          }
        );

        if (response.ok) {
          setLeads(leads.map(lead => 
            lead.id === id ? { ...lead, status: newStatus as Lead['status'] } : lead
          ));
          return;
        }
      } catch (edgeErr) {
        // Edge Function unavailable for status update, using direct DB
      }

      // Fallback: Update directly in DB
      const existingLead = await kvGet(id);
      if (existingLead) {
        const updatedLead = { ...existingLead, status: newStatus };
        const success = await kvSet(id, updatedLead);
        if (success) {
          setLeads(leads.map(lead => 
            lead.id === id ? { ...lead, status: newStatus as Lead['status'] } : lead
          ));
        } else {
          throw new Error('Failed to update lead status');
        }
      } else {
        throw new Error('Lead not found');
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleToggleOptOutAll = async (next: boolean) => {
    const targets = leads.filter(l => !!l.optedOut !== next);
    if (targets.length === 0) return;

    const optedOutAt = next ? new Date().toISOString() : undefined;

    // Optimistic update so the master checkbox flips immediately
    const targetIds = new Set(targets.map(t => t.id));
    setLeads(prev => prev.map(l =>
      targetIds.has(l.id) ? { ...l, optedOut: next, optedOutAt } : l
    ));
    let failed = 0;
    const updatedIds = new Set<string>();

    for (const lead of targets) {
      try {
        const existing = await kvGet(lead.id);
        if (!existing) { failed++; continue; }
        const success = await kvSet(lead.id, { ...existing, optedOut: next, optedOutAt });
        if (success) updatedIds.add(lead.id);
        else failed++;
      } catch {
        failed++;
      }
    }

    if (failed > 0) {
      // Roll back failed ones
      const failedIds = new Set([...targetIds].filter(id => !updatedIds.has(id)));
      setLeads(prev => prev.map(l =>
        failedIds.has(l.id) ? { ...l, optedOut: !next, optedOutAt: l.optedOutAt } : l
      ));
      if (updatedIds.size === 0) toast.error(`Failed to update ${failed} lead${failed === 1 ? '' : 's'}`);
      else toast.warning(`Updated ${updatedIds.size}, failed ${failed}`);
    }
  };

  const handleToggleOptOut = async (id: string, next: boolean) => {
    try {
      const existingLead = await kvGet(id);
      if (!existingLead) {
        toast.error('Lead not found');
        return;
      }
      const optedOutAt = next ? new Date().toISOString() : undefined;
      const updatedLead = { ...existingLead, optedOut: next, optedOutAt };
      const success = await kvSet(id, updatedLead);
      if (success) {
        setLeads(leads.map(l =>
          l.id === id ? { ...l, optedOut: next, optedOutAt } : l
        ));
      } else {
        toast.error('Failed to update opt-out status');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update');
    }
  };

  const handleSaveNote = async (id: string, note: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Please log in to save notes');
        return false;
      }

      const existingLead = await kvGet(id);
      if (!existingLead) {
        toast.error('Lead not found');
        return false;
      }

      const notesUpdatedAt = new Date().toISOString();
      const updatedLead = { ...existingLead, notes: note, notesUpdatedAt };
      const success = await kvSet(id, updatedLead);

      if (success) {
        setLeads(leads.map(l =>
          l.id === id ? { ...l, notes: note, notesUpdatedAt } : l
        ));
        toast.success('Note saved');
        return true;
      }
      toast.error('Failed to save note');
      return false;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save note');
      return false;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-blue-600 text-white border-none';
      case 'attempted':
        return 'bg-orange-500 text-white border-none';
      case 'contacted':
        return 'bg-yellow-600 text-white border-none';
      case 'qualified':
        return 'bg-purple-600 text-white border-none';
      case 'won':
        return 'bg-green-600 text-white border-none';
      case 'lost':
        return 'bg-red-600 text-white border-none';
      default:
        return 'bg-gray-600 text-white border-none';
    }
  };

  const toggleExpanded = (leadId: string) => {
    const newExpanded = new Set(expandedLeads);
    if (newExpanded.has(leadId)) {
      newExpanded.delete(leadId);
    } else {
      newExpanded.add(leadId);
    }
    setExpandedLeads(newExpanded);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#060606] flex items-center justify-center p-4">
        <div className="bg-[#1a1a1a] border border-gray-800 rounded-lg p-6 max-w-md">
          <div className="text-center">
            <div className="text-red-500 mb-4 text-4xl">⚠️</div>
            <h2 className="text-xl font-semibold mb-2 text-white">Error Loading Leads</h2>
            <p className="text-gray-400 mb-4">{error}</p>
            <Button onClick={onBack}>Back to Dashboard</Button>
          </div>
        </div>
      </div>
    );
  }

  const handleLogoutClick = async () => {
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

      // Store in database for cross-user cache invalidation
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
      } catch (e) { /* Edge Function unavailable */ }
      
      // Also write directly to DB as backup
      await kvSet("content:version", newCacheVersion);
      
      // Clear local in-memory + localStorage cache so admin sees fresh content immediately
      forceClearCMSCache();
      
      toast.success("Cache cleared for all users! Content will refresh on next page load.", {
        duration: 5000,
      });
    } catch (cacheErr) {
      toast.error("Failed to clear cache - please try again");
    }
  };

  const resendWhatsApp = async (leadId: string) => {
    setSendingWhatsapp(leadId);
    try {
      const lead = leads.find(l => l.id === leadId);
      if (!lead) {
        toast.error('Lead not found');
        return;
      }
      const response = await fetch(`${API_URL}/notify-whatsapp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({
          name: lead.name,
          email: lead.email,
          phone: lead.phone || '',
          location: lead.location || '',
          modelName: lead.modelName || '',
          configuration: lead.configuration || '',
          message: lead.additionalInfo || '',
          source: 'manual-resend',
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok && body?.sent) {
        toast.success('WhatsApp notification sent');
      } else if (!response.ok) {
        toast.error(`WhatsApp endpoint error (HTTP ${response.status}). Server may still be redeploying — try again in a minute.`);
      } else {
        toast.error(`WhatsApp not sent: ${body?.error || 'unknown error'}`);
      }
    } catch (err) {
      toast.error('Failed to send WhatsApp notification');
    } finally {
      setSendingWhatsapp(null);
    }
  };

  const retryEmail = async (leadId: string) => {
    setRetryingEmail(leadId);
    try {
      const lead = leads.find(l => l.id === leadId);
      if (!lead) {
        toast.error('Lead not found');
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Please log in to retry sending email');
        return;
      }

      const response = await fetch(
        `${API_URL}/leads/${leadId}/email`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
          },
        }
      );

      if (response.ok) {
        const updatedLead = { ...lead, emailSent: true };
        setLeads(leads.map(l => l.id === leadId ? updatedLead : l));
        toast.success('Email sent successfully');
      } else {
        toast.error('Failed to send email');
      }
    } catch (err) {
      toast.error('Failed to retry email');
    } finally {
      setRetryingEmail(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#060606] p-4 sm:p-8">
      <div className="max-w-[1400px] mx-auto">
        {/* Header with Logo and Actions */}
        <AdminNavigation
          onViewWebsite={onViewWebsite}
          onViewDashboard={onBack}
          onViewLeads={() => {}} // Already on leads page
          onRefresh={fetchLeads}
          onLogout={handleLogoutClick}
          onClearCache={forceCacheClear}
          newLeadsCount={newLeadsCount}
          isRefreshing={isLoading}
          activeView="leads"
        />

        {/* Title and Description */}
        <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-white mb-2">
              Leads Management
            </h1>
            <p className="text-[#888888]">
              {leads.length} {leads.length === 1 ? 'lead' : 'leads'} from contact form submissions
            </p>
          </div>
          <Button
            onClick={() => setBroadcastOpen(true)}
            disabled={leads.length === 0}
            className="bg-[#FE4747] hover:bg-[#e63e3e] text-white disabled:opacity-50"
          >
            <Send className="w-4 h-4 mr-1.5" />
            Send Message to All
          </Button>
        </div>

        <BroadcastMessageModal
          isOpen={broadcastOpen}
          onClose={() => setBroadcastOpen(false)}
          recipients={leads.filter((l) => !l.optedOut).map((l) => l.email)}
          excludedCount={leads.filter((l) => l.optedOut).length}
        />

        {/* Content */}
        {isLoading ? (
          <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
              <p className="text-gray-400">Loading leads...</p>
            </div>
          </div>
        ) : leads.length === 0 ? (
          <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 p-12 text-center">
            <Mail className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <h3 className="text-white mb-2">No leads yet</h3>
            <p className="text-gray-400 mb-6">Contact form submissions will appear here</p>
            <Button
              onClick={createTestLead}
              disabled={isCreatingTestLead}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isCreatingTestLead ? 'Creating...' : 'Create Test Lead'}
            </Button>
          </div>
        ) : (
          <div className="bg-[#1a1a1a] rounded-lg border border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="w-[40px]"></th>
                    <th
                      className="w-[60px] text-center px-2 py-4 text-sm font-medium text-gray-400"
                      title="Opt out of broadcast emails"
                    >
                      <div className="flex flex-col items-center gap-1">
                        <input
                          type="checkbox"
                          aria-label="Toggle opt-out for all leads"
                          title={leads.every(l => l.optedOut)
                            ? 'Click to opt all leads back in'
                            : 'Click to opt all leads out of broadcasts'}
                          checked={leads.length > 0 && leads.every(l => l.optedOut)}
                          ref={(el) => {
                            if (el) {
                              const optedCount = leads.filter(l => l.optedOut).length;
                              el.indeterminate = optedCount > 0 && optedCount < leads.length;
                            }
                          }}
                          onChange={(e) => handleToggleOptOutAll(e.target.checked)}
                          className="w-4 h-4 accent-red-500 cursor-pointer"
                        />
                        <span className="text-[10px] uppercase tracking-wider">Opt-out</span>
                      </div>
                    </th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Name</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Email/Phone</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Model/Config</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Location</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Submitted</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Status</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Email</th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => {
                    const configData = parseConfiguration(lead.configuration);
                    const isExpanded = expandedLeads.has(lead.id);
                    return [
                      <tr 
                        key={lead.id}
                        className="border-b border-gray-800 last:border-0 hover:bg-gray-900/50 transition-colors"
                      >
                        <td className="px-4 py-4">
                          <button
                            onClick={() => toggleExpanded(lead.id)}
                            className="text-gray-400 hover:text-white transition-colors p-1"
                            aria-label={isExpanded ? "Collapse message" : "Expand message"}
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-2 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={!!lead.optedOut}
                            onChange={(e) => handleToggleOptOut(lead.id, e.target.checked)}
                            title={lead.optedOut
                              ? `Opted out${lead.optedOutAt ? ` on ${formatDate(lead.optedOutAt)}` : ''} — excluded from broadcasts`
                              : 'Check to exclude from broadcast emails'}
                            className="w-4 h-4 accent-red-500 cursor-pointer"
                          />
                        </td>
                        <td className="px-6 py-4 text-white">
                          <div className="flex items-center gap-2">
                            <span>{lead.name}</span>
                            <InfoPopover
                              icon="message"
                              label="Message"
                              content={lead.additionalInfo}
                              emptyText="No message provided"
                            />
                            <InfoPopover
                              icon="note"
                              label="Internal Note"
                              content={lead.notes}
                              emptyText="No internal note yet"
                              meta={lead.notesUpdatedAt ? `Updated ${formatDate(lead.notesUpdatedAt)}` : undefined}
                            />
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <a 
                              href={`mailto:${lead.email}`}
                              className="text-blue-400 text-sm underline hover:text-blue-300 transition-colors"
                            >
                              {lead.email}
                            </a>
                            <a
                              href={`tel:${(lead.phone || '').replace(/[^+\d]/g, '')}`}
                              className="text-blue-400 text-sm underline hover:text-blue-300 transition-colors"
                            >
                              {lead.phone}
                            </a>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-white">{lead.modelName}</span>
                            <div className="flex flex-col">
                              <span className="text-[#888888] text-sm">{configData.configName}</span>
                              <span className="text-[#888888] text-sm">{configData.price}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-[#888888] text-sm">{lead.location}</td>
                        <td className="px-6 py-4 text-[#888888] text-sm">{formatDate(lead.submittedAt)}</td>
                        <td className="px-6 py-4">
                          <Select
                            value={lead.status}
                            onValueChange={(value) => handleStatusChange(lead.id, value)}
                          >
                            <SelectTrigger className={`w-[150px] text-xs ${getStatusColor(lead.status)}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {STATUS_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-6 py-4 text-left">
                          {lead.emailSent ? (
                            <span className="flex items-center gap-1 text-green-400 text-xs">
                              <CheckCircle className="w-3.5 h-3.5" /> Sent
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-gray-500 text-xs">
                              <XCircle className="w-3.5 h-3.5" /> Pending
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(lead.id)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-950/30"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>,
                      isExpanded && (
                        <tr key={`${lead.id}-expanded`} className="border-b border-gray-800 bg-gray-900/30">
                          <td colSpan={10} className="px-6 py-4">
                            <div className="pl-10 space-y-4">
                              <div>
                                {lead.language && <p>Language: {String(lead.language)}</p>}
                                {(["first","last"] as const).map(key => {
                                  const touch = lead.attribution?.[key];
                                  return touch && <p key={key} className="break-words text-sm text-gray-300">
                                    {key==="first"?"First":"Last"} campaign: {["utm_source","utm_medium","utm_campaign","utm_content"].map(k=>String(touch[k]||"—")).join(" / ")}
                                  </p>;
                                })}
                                <div className="mb-2 text-sm font-medium text-gray-400">Message:</div>
                                <div className="text-white text-sm bg-[#1a1a1a] border border-gray-700 rounded-lg p-4 whitespace-pre-wrap">
                                  {lead.additionalInfo || 'No message provided'}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => resendWhatsApp(lead.id)}
                                  disabled={sendingWhatsapp === lead.id}
                                  className="border-green-700 text-green-400 hover:bg-green-950/30"
                                >
                                  {sendingWhatsapp === lead.id ? (
                                    <><RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" /> Sending…</>
                                  ) : (
                                    <><MessageSquare className="w-3.5 h-3.5 mr-1.5" /> Send to my WhatsApp</>
                                  )}
                                </Button>
                                {lead.phone && (
                                  <a
                                    href={`https://wa.me/${(lead.phone || '').replace(/[^\d]/g, '').replace(/^0/, '40')}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-700 px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-800"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" /> Chat lead on WhatsApp
                                  </a>
                                )}
                              </div>
                              <NoteEditor
                                key={`note-${lead.id}-${lead.notesUpdatedAt || ''}`}
                                initialNote={lead.notes || ''}
                                lastUpdated={lead.notesUpdatedAt}
                                onSave={(note) => handleSaveNote(lead.id, note)}
                                formatDate={formatDate}
                              />
                            </div>
                          </td>
                        </tr>
                      )
                    ].filter(Boolean);
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Email Diagnostics Panel */}
        <div className="mt-6">
          <button
            onClick={() => setShowDiagnostics(!showDiagnostics)}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
          >
            <Activity className="w-4 h-4" />
            {showDiagnostics ? 'Hide Email Diagnostics' : 'Email Diagnostics'}
            {showDiagnostics ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {showDiagnostics && (
            <div className="mt-3 bg-[#111] rounded-lg border border-gray-800 p-5 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h3 className="text-white">Email Pipeline Diagnostics</h3>
                  <p className="text-gray-500 text-xs mt-1">
                    Tests: Edge Function reachability → Resend API key → Send test email
                  </p>
                </div>
                <Button
                  onClick={runDiagnostics}
                  disabled={diagRunning}
                  className="bg-[#FE4747] hover:bg-[#e63e3e] text-white text-sm"
                >
                  {diagRunning ? (
                    <><RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" /> Running...</>
                  ) : (
                    <><Activity className="w-3.5 h-3.5 mr-1.5" /> Run Full Diagnostic</>
                  )}
                </Button>
              </div>

              {/* URL info */}
              <div className="bg-black/40 rounded px-3 py-2 text-xs text-gray-500 font-mono break-all">
                Edge Function URL: {API_URL}/send-email
              </div>

              {diagResults && (
                <div className="space-y-3">
                  {/* Step 1: Health */}
                  <DiagStep
                    step={1}
                    label="Edge Function Health Check"
                    sublabel={`GET ${API_URL}/health`}
                    ok={diagResults.healthCheck.ok}
                    detail={
                      diagResults.healthCheck.ok
                        ? `Status ${diagResults.healthCheck.status} — Function is deployed and responding`
                        : diagResults.healthCheck.error
                        ? `Network error: ${diagResults.healthCheck.error}`
                        : `Status ${diagResults.healthCheck.status} — ${diagResults.healthCheck.status === 404 ? 'Edge Function NOT DEPLOYED! Deploy from Supabase Dashboard → Edge Functions' : diagResults.healthCheck.body}`
                    }
                  />

                  {/* Step 2: Email config */}
                  <DiagStep
                    step={2}
                    label="Resend API Key Check"
                    sublabel={`GET ${API_URL}/test-email-config`}
                    ok={diagResults.emailConfigCheck.ok && diagResults.emailConfigCheck.body?.hasResendKey}
                    detail={
                      diagResults.emailConfigCheck.ok
                        ? diagResults.emailConfigCheck.body?.hasResendKey
                          ? `RESEND_API_KEY is set (${diagResults.emailConfigCheck.body.resendKeyLength} chars)`
                          : 'RESEND_API_KEY is NOT SET! Add it in Supabase Dashboard → Edge Functions → Secrets'
                        : diagResults.emailConfigCheck.error
                        ? `Network error: ${diagResults.emailConfigCheck.error}`
                        : `Status ${diagResults.emailConfigCheck.status}`
                    }
                  />

                  {/* Step 3: Test email */}
                  <DiagStep
                    step={3}
                    label="Send Test Email"
                    sublabel={`POST ${API_URL}/send-email → octavian.dumitrescu@gmail.com`}
                    ok={diagResults.sendTestEmail.ok}
                    detail={
                      diagResults.sendTestEmail.ok
                        ? 'Test email sent successfully! Check your inbox.'
                        : diagResults.sendTestEmail.error
                        ? `Network error: ${diagResults.sendTestEmail.error}`
                        : `Status ${diagResults.sendTestEmail.status}: ${JSON.stringify(diagResults.sendTestEmail.body)}`
                    }
                  />

                  {/* Summary */}
                  <div className={`rounded-lg p-3 text-sm ${
                    diagResults.sendTestEmail.ok
                      ? 'bg-green-950/30 border border-green-800 text-green-300'
                      : !diagResults.healthCheck.ok
                      ? 'bg-red-950/30 border border-red-800 text-red-300'
                      : 'bg-yellow-950/30 border border-yellow-800 text-yellow-300'
                  }`}>
                    {diagResults.sendTestEmail.ok ? (
                      <>Pipeline is working! If emails still don't arrive, check your spam folder or Resend's "from" domain restrictions (onboarding@resend.dev can only send to the Resend account owner's email).</>
                    ) : !diagResults.healthCheck.ok ? (
                      <>The Edge Function is not reachable (likely not deployed). The function code exists in the codebase but needs to be deployed to Supabase. Leads are still saved to the database — emails will be delivered once the function is live.</>
                    ) : (
                      <>The Edge Function is reachable but the email send failed. Check the Resend API key in Supabase Secrets and verify the Resend account status at resend.com/emails.</>
                    )}
                  </div>
                </div>
              )}

              {/* Diagnostic logs */}
              {getEmailDiagnosticLogs().length > 0 && (
                <details className="text-xs">
                  <summary className="text-gray-500 cursor-pointer hover:text-gray-300">
                    Raw diagnostic logs ({getEmailDiagnosticLogs().length})
                  </summary>
                  <div className="mt-2 bg-black/60 rounded p-3 max-h-48 overflow-y-auto font-mono space-y-1">
                    {getEmailDiagnosticLogs().map((log, i) => (
                      <div key={i} className={
                        log.level === 'error' ? 'text-red-400' :
                        log.level === 'warn' ? 'text-yellow-400' : 'text-gray-400'
                      }>
                        [{new Date(log.timestamp).toLocaleTimeString()}] {log.message}
                        {log.details && <span className="text-gray-600"> {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}</span>}
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Small reusable diagnostic step indicator */
function DiagStep({ step, label, sublabel, ok, detail }: {
  step: number;
  label: string;
  sublabel: string;
  ok: boolean;
  detail: string;
}) {
  return (
    <div className={`flex gap-3 items-start rounded-lg p-3 ${ok ? 'bg-green-950/20' : 'bg-red-950/20'}`}>
      <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs ${
        ok ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
      }`}>
        {ok ? '✓' : '✗'}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-white text-sm">Step {step}: {label}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded ${ok ? 'bg-green-800 text-green-200' : 'bg-red-800 text-red-200'}`}>
            {ok ? 'PASS' : 'FAIL'}
          </span>
        </div>
        <div className="text-gray-600 text-xs mt-0.5 font-mono break-all">{sublabel}</div>
        <div className={`text-xs mt-1 ${ok ? 'text-green-400' : 'text-red-400'}`}>{detail}</div>
      </div>
    </div>
  );
}

function InfoPopover({
  icon,
  label,
  content,
  emptyText,
  meta,
}: {
  icon: 'message' | 'note';
  label: string;
  content?: string;
  emptyText: string;
  meta?: string;
}) {
  const [open, setOpen] = useState(false);
  const normalized = (content || '').trim().toLowerCase();
  const EMPTY_PLACEHOLDERS = ['', 'n/a', 'na', '-', '--', 'none', 'null', 'undefined', 'not specified', 'no message', 'no message provided'];
  const hasContent = !EMPTY_PLACEHOLDERS.includes(normalized);
  const Icon = icon === 'message' ? MessageSquare : StickyNote;
  const inactive = 'bg-transparent text-gray-700 hover:text-gray-500 opacity-60';
  const tone = !hasContent
    ? inactive
    : icon === 'message'
      ? 'bg-blue-600/20 text-blue-300 hover:bg-blue-600/30'
      : 'bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/30';

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}
        title={label}
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full transition-colors ${tone}`}
      >
        <Icon className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div
          role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 w-[320px] max-w-[80vw] bg-[#1a1a1a] border border-gray-700 rounded-lg shadow-xl p-3 text-left"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] uppercase tracking-wider text-gray-400">{label}</span>
            {meta && <span className="text-[10px] text-gray-500">{meta}</span>}
          </div>
          <div className={`text-xs whitespace-pre-wrap break-words ${hasContent ? 'text-white' : 'text-gray-500 italic'}`}>
            {hasContent ? content : emptyText}
          </div>
        </div>
      )}
    </span>
  );
}

function NoteEditor({
  initialNote,
  lastUpdated,
  onSave,
  formatDate,
}: {
  initialNote: string;
  lastUpdated?: string;
  onSave: (note: string) => Promise<boolean>;
  formatDate: (s: string) => string;
}) {
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const dirty = note !== initialNote;

  const handleSave = async () => {
    setSaving(true);
    await onSave(note);
    setSaving(false);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-400">
          <StickyNote className="w-4 h-4 text-yellow-400" />
          Internal Note
        </div>
        {lastUpdated && (
          <span className="text-xs text-gray-500">
            Last updated: {formatDate(lastUpdated)}
          </span>
        )}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={4}
        placeholder="Why did you win or lose this lead? Add context, follow-up dates, objections, next steps…"
        className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg p-3 text-white text-sm focus:outline-none focus:border-yellow-600 transition-colors resize-y"
      />
      <div className="mt-2 flex items-center justify-end gap-2">
        {dirty && (
          <span className="text-xs text-yellow-400">Unsaved changes</span>
        )}
        <Button
          onClick={handleSave}
          disabled={!dirty || saving}
          size="sm"
          className="bg-yellow-600 hover:bg-yellow-700 text-white disabled:opacity-50"
        >
          {saving ? (
            <><RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" /> Saving…</>
          ) : (
            <><Save className="w-3.5 h-3.5 mr-1.5" /> Save Note</>
          )}
        </Button>
      </div>
    </div>
  );
}

export default LeadsManagement;