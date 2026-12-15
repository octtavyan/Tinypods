import {attribution,canonicalModel} from "./adJourney";
import {confirmedLead} from "./analytics";
/**
 * Email sending utility with reliable fallback
 * 
 * Strategy:
 * 1. Save lead to Supabase kv_store as `lead:*` key (guaranteed to work via direct DB)
 *    — This ensures LeadsManagement can always find the lead.
 * 2. Attempt to send email via Edge Function → Resend (best-effort)
 * 3. Return success if at least the DB save worked
 * 
 * This ensures no form submissions are ever lost, even when the Edge Function
 * is unavailable (404s). The saved leads appear instantly in LeadsManagement.
 */
import { supabase } from "./supabase/client";
import { API_URL } from "./api-url";
import { publicAnonKey } from "./supabase/info";
import { isEdgeFunctionDown, resetEdgeFunctionStatus, setEdgeFunctionStatus } from "./supabase-direct";

const TABLE = "kv_store_c6f59878";
const ADMIN_EMAIL = "octavian.dumitrescu@gmail.com";

// ── Diagnostic logging stored in memory for admin panel ──
const MAX_LOGS = 50;
const _diagnosticLogs: Array<{ timestamp: string; level: string; message: string; details?: any }> = [];

function diagLog(level: "info" | "warn" | "error", message: string, details?: any) {
  const entry = { timestamp: new Date().toISOString(), level, message, details };
  _diagnosticLogs.unshift(entry);
  if (_diagnosticLogs.length > MAX_LOGS) _diagnosticLogs.length = MAX_LOGS;
  if (level === "error") console.error(`[send-email] ${message}`, details || "");
  else if (level === "warn") console.warn(`[send-email] ${message}`, details || "");
  else console.log(`[send-email] ${message}`, details || "");
}

/** Returns recent diagnostic logs for the admin panel */
export function getEmailDiagnosticLogs() {
  return [..._diagnosticLogs];
}

/** 
 * Test the Edge Function connectivity and email config.
 * Returns a detailed diagnostic report.
 */
export async function runEmailDiagnostics(): Promise<{
  edgeFunctionUrl: string;
  healthCheck: { ok: boolean; status?: number; body?: string; error?: string };
  emailConfigCheck: { ok: boolean; status?: number; body?: any; error?: string };
  sendTestEmail: { ok: boolean; status?: number; body?: any; error?: string };
}> {
  // Reset cached Edge Function status so we always do a fresh probe
  resetEdgeFunctionStatus();
  
  const baseUrl = API_URL;
  const results: any = {
    edgeFunctionUrl: baseUrl,
    healthCheck: { ok: false },
    emailConfigCheck: { ok: false },
    sendTestEmail: { ok: false },
  };

  // 1. Health check
  try {
    diagLog("info", "Running health check...", { url: `${baseUrl}/health` });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${baseUrl}/health`, {
      headers: { Authorization: `Bearer ${publicAnonKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const body = await res.text().catch(() => "");
    results.healthCheck = { ok: res.ok, status: res.status, body };
    diagLog(res.ok ? "info" : "error", `Health check: ${res.status}`, body);
  } catch (err: any) {
    results.healthCheck = { ok: false, error: err.message };
    diagLog("error", "Health check failed", err.message);
  }

  // 2. Email config check
  try {
    diagLog("info", "Checking email config...", { url: `${baseUrl}/test-email-config` });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${baseUrl}/test-email-config`, {
      headers: { Authorization: `Bearer ${publicAnonKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const body = await res.json().catch(() => ({}));
    results.emailConfigCheck = { ok: res.ok, status: res.status, body };
    diagLog(res.ok ? "info" : "error", `Email config check: ${res.status}`, body);
  } catch (err: any) {
    results.emailConfigCheck = { ok: false, error: err.message };
    diagLog("error", "Email config check failed", err.message);
  }

  // 3. Send a real test email
  try {
    diagLog("info", "Sending test email...", { url: `${baseUrl}/send-email`, to: ADMIN_EMAIL });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(`${baseUrl}/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${publicAnonKey}`,
      },
      body: JSON.stringify({
        to: ADMIN_EMAIL,
        subject: `🔧 TINYPODS Diagnostic Test — ${new Date().toLocaleString("en-GB", { timeZone: "Europe/Bucharest" })}`,
        html: `<div style="font-family:Arial,sans-serif;padding:20px;"><h2 style="color:#FE4747;">Email Diagnostics Test</h2><p>If you see this email, the Edge Function → Resend pipeline is working correctly.</p><p>Sent at: ${new Date().toISOString()}</p></div>`,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const body = await res.json().catch(() => ({}));
    results.sendTestEmail = { ok: res.ok, status: res.status, body };
    
    if (res.ok) {
      setEdgeFunctionStatus(true);
      diagLog("info", "✅ Test email sent successfully!", body);
    } else {
      diagLog("error", `Test email failed: ${res.status}`, body);
      if (res.status === 404) {
        setEdgeFunctionStatus(false);
        diagLog("error", "404 = Edge Function NOT DEPLOYED. Deploy it from Supabase Dashboard → Edge Functions.");
      }
    }
  } catch (err: any) {
    results.sendTestEmail = { ok: false, error: err.message };
    diagLog("error", "Test email call failed", err.message);
    setEdgeFunctionStatus(false);
  }

  return results;
}

interface ContactSubmission {
  language?: string;
  addons?: string[];
  name: string;
  email: string;
  phone?: string;
  location?: string;
  type?: string;
  message?: string;
  modelName?: string;
  configuration?: string;
}

interface SendEmailResult {
  leadId?: string;
  success: boolean;
  emailSent: boolean;
  dataSaved: boolean;
  error?: string;
}

/**
 * Generates a unique lead ID for storing in the KV store
 * Uses `lead:` prefix so LeadsManagement can find it via kvGetByPrefix('lead:')
 */
function generateLeadId(): string {
  const timestamp = Date.now();
  const random = Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
  return `lead:${timestamp}-${random}`;
}

/**
 * Build a Lead object matching the LeadsManagement interface
 */
function buildLead(
  source: "configure" | "contact",
  data: ContactSubmission
): { id: string; lead: Record<string, any> } {
  const id = generateLeadId();
  const lead = {
    id,
    name: data.name,
    email: data.email,
    phone: data.phone || "",
    location: data.location || "",
    modelKey: canonicalModel(data.modelName),
    language: data.language,
    addons: data.addons || [],
    attribution: attribution(),
    additionalInfo: data.message || "",
    modelName: data.modelName || (source === "contact" ? "General Inquiry" : "Not specified"),
    configuration: data.configuration || "N/A",
    submittedAt: new Date().toISOString(),
    emailSent: false,
    status: "new" as const,
    source,
  };
  return { id, lead };
}

/**
 * Save lead to the kv_store table (direct Supabase insert)
 * Stored under `lead:*` key so LeadsManagement picks it up.
 * 
 * Now includes retry logic for reliability.
 */
async function saveLead(
  id: string,
  lead: Record<string, any>
): Promise<boolean> {
  const MAX_RETRIES = 3;
  
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      diagLog("info", `Saving lead (attempt ${attempt}/${MAX_RETRIES})`, { id });
      
      const { error } = await supabase
        .from(TABLE)
        .upsert({ key: id, value: lead }, { onConflict: "key", ignoreDuplicates: true });

      if (error) {
        diagLog("error", `DB save failed (attempt ${attempt}/${MAX_RETRIES}):`, "Database request failed");
        
        // If this is not the last attempt, wait before retrying
        if (attempt < MAX_RETRIES) {
          await new Promise(resolve => setTimeout(resolve, 500 * attempt)); // Exponential backoff
          continue;
        }
        
        return false;
      }

      diagLog("info", `✅ Lead saved successfully: ${id}`);
      return true;
    } catch (err) {
      diagLog("error", `DB save exception (attempt ${attempt}/${MAX_RETRIES}):`, err);
      
      // If this is not the last attempt, wait before retrying
      if (attempt < MAX_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, 500 * attempt)); // Exponential backoff
        continue;
      }
      
      return false;
    }
  }
  
  return false;
}

/**
 * Mark a lead as email-sent in the DB
 */
async function markEmailSent(id: string, lead: Record<string, any>): Promise<void> {
  try {
    await supabase
      .from(TABLE)
      .update({value:{...lead,emailSent:true}})
      .eq("key",id)
      .eq("value->>status","new")
      .is("value->>notes",null)
      .is("value->>notesUpdatedAt",null)
      .is("value->>optedOut",null);
  } catch {
    // Non-critical, just log
    console.warn("[send-email] Could not mark email as sent for", id);
  }
}

/**
 * Build HTML email body for a lead notification
 */
function buildEmailHtml(data: ContactSubmission, source: "configure" | "contact"): string {
  const title = source === "configure"
    ? "New Configuration Request from Tinypods Website"
    : "New Contact Message from Tinypods Website";

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #060606; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0; color: #FE4747;">${title}</h2>
      </div>
      <div style="background: #f9f9f9; padding: 20px; border: 1px solid #e0e0e0; border-radius: 0 0 8px 8px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #333; width: 140px;">Name:</td>
            <td style="padding: 8px 0; color: #555;">${data.name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #333;">Email:</td>
            <td style="padding: 8px 0; color: #555;"><a href="mailto:${data.email}" clicktracking="off">${data.email}</a></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #333;">Phone:</td>
            <td style="padding: 8px 0; color: #555;"><a href="tel:${(data.phone || '').replace(/[^+\d]/g, '')}" clicktracking="off">${data.phone || "Not provided"}</a></td>
          </tr>
          ${data.location ? `
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #333;">Location:</td>
            <td style="padding: 8px 0; color: #555;">${data.location}</td>
          </tr>` : ""}
          ${data.modelName && data.modelName !== "Not specified" ? `
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #333;">Model:</td>
            <td style="padding: 8px 0; color: #555;">${data.modelName}</td>
          </tr>` : ""}
          ${data.configuration && data.configuration !== "N/A" && data.configuration !== "Not specified" ? `
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #333;">Configuration:</td>
            <td style="padding: 8px 0; color: #555;">${data.configuration}</td>
          </tr>` : ""}
          ${data.message ? `
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #333; vertical-align: top;">Message:</td>
            <td style="padding: 8px 0; color: #555; white-space: pre-wrap;">${data.message}</td>
          </tr>` : ""}
        </table>
        <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 16px 0;">
        <p style="font-size: 12px; color: #999; margin: 0;">
          Received at: ${new Date().toLocaleString("en-GB", { timeZone: "Europe/Bucharest" })} (Bucharest time)
        </p>
      </div>
    </div>
  `;
}

/**
 * Attempt to send email via Edge Function → Resend
 * Sends the properly formatted {to, subject, html} payload that the endpoint expects.
 * 
 * If the Edge Function is known to be down, resets the status every 5 minutes
 * to allow a retry (the TTL in supabase-direct handles this).
 */
async function sendViaEdgeFunction(
  data: ContactSubmission,
  source: "configure" | "contact"
): Promise<boolean> {
  // Skip if we already know the Edge Function is down
  if (isEdgeFunctionDown()) {
    diagLog("warn", "Edge Function known to be down, skipping email attempt");
    return false;
  }

  try {
    const subject = source === "configure"
      ? `🏠 New Config Request: ${data.modelName || "Unknown"} — ${data.name}`
      : `📩 New Contact: ${data.name}`;

    const html = buildEmailHtml(data, source);

    diagLog("info", `Sending ${source} email...`, { to: ADMIN_EMAIL, url: `${API_URL}/send-email` });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

    const response = await fetch(`${API_URL}/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${publicAnonKey}`,
      },
      body: JSON.stringify({
        to: ADMIN_EMAIL,
        subject,
        html,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      diagLog("error", `Edge Function returned ${response.status}`, "Email request rejected");
      
      // Mark down on 404 (not deployed) or 500+ (server error)
      if (response.status === 404 || response.status >= 500) {
        setEdgeFunctionStatus(false);
      }
      return false;
    }

    // Edge Function is working! Mark it as up.
    setEdgeFunctionStatus(true);
    diagLog("info", "Email sent via Edge Function → Resend");
    return true;
  } catch (err: any) {
    diagLog("error", "Edge Function call failed", err?.message || String(err));
    setEdgeFunctionStatus(false);
    return false;
  }
}

/**
 * Fire a WhatsApp notification to the site owner for a new lead (best-effort).
 * Uses the server /notify-whatsapp endpoint (CallMeBot) so the API key stays
 * server-side. Never throws — the lead is already saved regardless.
 */
async function notifyWhatsApp(data: ContactSubmission, source: "configure" | "contact"): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(`${API_URL}/notify-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${publicAnonKey}`,
      },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        phone: data.phone || "",
        location: data.location || "",
        modelName: data.modelName || "",
        configuration: data.configuration || "",
        message: data.message || "",
        source,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const body = await response.json().catch(() => ({}));
    if (response.ok && body?.sent) {
      diagLog("info", "WhatsApp lead notification sent");
      return true;
    }
    diagLog("warn", "WhatsApp notification not sent");
    return false;
  } catch (err: any) {
    diagLog("warn", "WhatsApp notification failed", err?.message || String(err));
    return false;
  }
}

/**
 * Send a configure/quote request email (from ContactModal)
 *
 * Saves lead to DB first (reliable), then attempts Edge Function email delivery.
 */
const pending = new Map<string,Promise<SendEmailResult>>();
const retries = new Map<string,{id:string,expires:number}>();

async function submit(source:"contact"|"configure",data:ContactSubmission):Promise<SendEmailResult> {
  const serialized = JSON.stringify([source,data]);
  const running=pending.get(serialized);
  if (running) return running;
  const attempt = async () => {
    const key = crypto.subtle
      ? Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(serialized)))).join("-")
      : serialized;
    const {lead}=buildLead(source,data);
    const retry=retries.get(key);
    const id:string=retry && retry.expires>Date.now()?retry.id:lead.id;
    lead.id=id;
    if (!await saveLead(id,lead)) {
      const expires=Date.now()+300000;
      retries.set(key,{id,expires});
      setTimeout(()=>{if(retries.get(key)?.expires===expires) retries.delete(key);},300000);
      return {success:false,dataSaved:false,emailSent:false,error:"Failed to save submission"};
    }
    retries.delete(key);
    try { confirmedLead(id,lead.modelKey); } catch { /* never change save outcome */ }
    let emailSent=false;
    try {
      resetEdgeFunctionStatus();
      const [email] = await Promise.allSettled([
        sendViaEdgeFunction(data,source),notifyWhatsApp(data,source)
      ]);
      emailSent=email.status==="fulfilled" && email.value;
      if(emailSent) await markEmailSent(id,lead);
    } catch { /* notification failures are independent of persistence */ }
    return {success:true,dataSaved:true,emailSent,leadId:id};
  };
  const task=attempt().finally(()=>pending.delete(serialized));
  pending.set(serialized,task);
  return task;
}

export function sendConfigureRequest(data:ContactSubmission) { return submit("configure",data); }
export function sendContactMessage(data:ContactSubmission) { return submit("contact",data); }
