// WhatsApp notification utility.
//
// Sends a WhatsApp message to the site owner whenever a new lead arrives, using
// the free CallMeBot personal-WhatsApp API. This is deliberately lightweight —
// no WhatsApp Business API / Twilio account needed.
//
// Setup (one-time, done by the owner):
//   1. Add the CallMeBot number +34 644 51 95 23 to phone contacts.
//   2. Send the WhatsApp message "I allow callmebot to send me messages" to it.
//   3. CallMeBot replies with an API key. Store it as the CALLMEBOT_API_KEY secret.
//
// The destination number defaults to the owner's number but can be overridden
// with the WHATSAPP_NOTIFY_NUMBER secret (digits only, incl. country code).

const DEFAULT_NOTIFY_NUMBER = "40752109002";

export interface LeadNotification {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  modelName?: string;
  configuration?: string;
  message?: string;
  source?: string;
  submittedAt?: string;
}

/** Normalise a phone number to a wa.me-friendly digit string (with country code). */
function normalizePhone(raw: string): string {
  let digits = (raw || "").replace(/[^\d+]/g, "").replace(/^\+/, "");
  // Romanian local format 07xxxxxxxx -> 407xxxxxxxx
  if (digits.startsWith("0")) digits = "40" + digits.slice(1);
  return digits;
}

/** Build the human-readable WhatsApp message text for a lead. */
function buildMessage(lead: LeadNotification): string {
  const lines: string[] = [];
  lines.push("🎯 New Tinypods Lead");
  if (lead.name) lines.push(`👤 ${lead.name}`);
  if (lead.phone) lines.push(`📞 ${lead.phone}`);
  if (lead.email) lines.push(`✉️ ${lead.email}`);
  if (lead.modelName && lead.modelName !== "Not specified")
    lines.push(`🏠 Model: ${lead.modelName}`);
  if (
    lead.configuration &&
    lead.configuration !== "N/A" &&
    lead.configuration !== "Not specified"
  )
    lines.push(`⚙️ ${lead.configuration}`);
  if (lead.location) lines.push(`📍 ${lead.location}`);
  if (lead.message) lines.push(`💬 ${lead.message}`);

  // Tap-to-call / open chat link (opens the lead's number in WhatsApp).
  if (lead.phone) {
    const wa = normalizePhone(lead.phone);
    if (wa) lines.push(`\n➡️ Call on WhatsApp: https://wa.me/${wa}`);
  }
  return lines.join("\n");
}

/**
 * Send a WhatsApp notification for a new lead. Best-effort: never throws, always
 * resolves with a status object so callers can log without failing the request.
 */
export async function notifyLeadWhatsApp(
  lead: LeadNotification,
): Promise<{ sent: boolean; error?: string }> {
  const apiKey = Deno.env.get("CALLMEBOT_API_KEY")?.trim();
  if (!apiKey) {
    const error = "CALLMEBOT_API_KEY is not set in Edge Function secrets";
    console.error("[WhatsApp]", error);
    return { sent: false, error };
  }

  const number =
    Deno.env.get("WHATSAPP_NOTIFY_NUMBER")?.replace(/[^\d]/g, "") ||
    DEFAULT_NOTIFY_NUMBER;

  const text = buildMessage(lead);
  const url =
    `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(number)}` +
    `&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apiKey)}`;

  // CallMeBot's free tier rate-limits (~1 msg/min) and answers bursts with a
  // 503 "Too many requests". Retry a few times with growing backoff so a lead
  // notification isn't lost just because two arrived close together.
  const MAX_ATTEMPTS = 3;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let lastError = "";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      console.log(`[WhatsApp] Sending lead notification to ${number} (attempt ${attempt}/${MAX_ATTEMPTS})`);
      const resp = await fetch(url, { method: "GET" });
      const body = await resp.text();

      // CallMeBot returns 503 for rate limiting and sometimes wraps a queued/
      // throttled response in a 200 body containing "Too many requests".
      const rateLimited = resp.status === 503 || resp.status === 429 || /too many requests/i.test(body);

      if (resp.ok && !rateLimited) {
        console.log("[WhatsApp] Notification sent:", body.slice(0, 200));
        return { sent: true };
      }

      lastError = `CallMeBot ${resp.status}: ${body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180)}`;
      console.error(`[WhatsApp] ${rateLimited ? "Rate limited" : "Error"} (attempt ${attempt}):`, lastError);

      if (rateLimited && attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 8000); // 8s, then 16s — CallMeBot needs ~1 min spacing
        continue;
      }
      return { sent: false, error: lastError };
    } catch (err: any) {
      lastError = err?.message || String(err);
      console.error(`[WhatsApp] Request failed (attempt ${attempt}):`, lastError);
      if (attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 3000);
        continue;
      }
      return { sent: false, error: lastError };
    }
  }

  return { sent: false, error: lastError || "unknown error" };
}
