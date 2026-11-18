import { useMemo, useState } from "react";
import { X, Send, RefreshCw, CheckCircle, XCircle } from "lucide-react";
import { Button } from "./ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { toast } from "sonner@2.0.3";
import { API_URL } from "../utils/api-url";
import { publicAnonKey } from "../utils/supabase/info";
import { useSiteSettings } from "../contexts/SiteSettingsContext";

interface BroadcastMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipients: string[]; // email addresses
}

type Template = "blank" | "promo";
type Lang = "en" | "ro";

function wrapHtml(subject: string, body: string) {
  const safeBody = body.replace(/\n/g, "<br/>");
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #060606; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0; color: #FE4747;">${subject}</h2>
      </div>
      <div style="background: #f9f9f9; padding: 24px; border: 1px solid #e0e0e0; border-radius: 0 0 8px 8px; color: #333; line-height: 1.6;">
        ${safeBody}
        <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 24px 0;">
        <p style="font-size: 12px; color: #999; margin: 0;">TINYPODS — tinypods.ro</p>
      </div>
    </div>
  `;
}

export function BroadcastMessageModal({ isOpen, onClose, recipients }: BroadcastMessageModalProps) {
  const { settings } = useSiteSettings();
  const [template, setTemplate] = useState<Template>("blank");
  const [lang, setLang] = useState<Lang>("en");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState({ sent: 0, failed: 0, total: 0 });

  const uniqueRecipients = useMemo(() => {
    const set = new Set<string>();
    for (const r of recipients) {
      const e = (r || "").trim().toLowerCase();
      if (e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) set.add(e);
    }
    return [...set];
  }, [recipients]);

  const applyPromoTemplate = (nextLang: Lang = lang) => {
    const ro = nextLang === "ro";
    const headline = ro ? settings.promoHeadlineRo : settings.promoHeadlineEn;
    const sub = ro ? settings.promoSubRo : settings.promoSubEn;
    const tagline = ro ? settings.promoTaglineRo : settings.promoTaglineEn;
    const body = ro ? settings.promoBodyRo : settings.promoBodyEn;
    const footer = ro ? settings.promoFooterRo : settings.promoFooterEn;
    setSubject(`${headline} — ${sub}`);
    setMessage(
      `${headline}\n${sub}\n\n"${tagline}"\n\n${body}\n\n${footer}\n\nReply to this email or visit www.tinypods.ro to claim the offer.`
    );
  };

  const onTemplateChange = (v: string) => {
    const t = (v as Template) || "blank";
    setTemplate(t);
    if (t === "promo") applyPromoTemplate(lang);
    else {
      setSubject("");
      setMessage("");
    }
  };

  const onLangChange = (v: string) => {
    const l = (v as Lang) || "en";
    setLang(l);
    if (template === "promo") applyPromoTemplate(l);
  };

  const canSend = !sending && subject.trim() && message.trim() && uniqueRecipients.length > 0;

  const handleSend = async () => {
    if (!canSend) return;
    if (
      !window.confirm(
        `Send this message to ${uniqueRecipients.length} recipient${uniqueRecipients.length === 1 ? "" : "s"}?`
      )
    )
      return;

    setSending(true);
    setProgress({ sent: 0, failed: 0, total: uniqueRecipients.length });

    const html = wrapHtml(subject.trim(), message.trim());
    let sent = 0;
    let failed = 0;

    // Send sequentially with a tiny delay to be gentle on the Edge Function
    for (const to of uniqueRecipients) {
      try {
        const res = await fetch(`${API_URL}/send-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({ to, subject: subject.trim(), html }),
        });
        if (res.ok) sent++;
        else failed++;
      } catch {
        failed++;
      }
      setProgress({ sent, failed, total: uniqueRecipients.length });
      await new Promise((r) => setTimeout(r, 120));
    }

    setSending(false);

    if (failed === 0) {
      toast.success(`Sent ${sent} email${sent === 1 ? "" : "s"} successfully.`);
      onClose();
    } else if (sent === 0) {
      toast.error(`All ${failed} sends failed. Check email diagnostics.`);
    } else {
      toast.warning(`Sent ${sent}, failed ${failed}.`);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={sending ? undefined : onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[640px] bg-[#111] border border-gray-800 rounded-xl text-white max-h-[90vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-[#111] border-b border-gray-800 px-6 py-4 flex items-center justify-between">
          <h2 className="text-white">Send Message to All Leads</h2>
          <button
            onClick={onClose}
            disabled={sending}
            className="text-gray-400 hover:text-white disabled:opacity-30"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-lg px-4 py-3 text-sm">
            <span className="text-gray-400">Recipients: </span>
            <span className="text-white">{uniqueRecipients.length}</span>
            <span className="text-gray-500"> unique valid email{uniqueRecipients.length === 1 ? "" : "s"}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 uppercase tracking-wider">Template</label>
              <Select value={template} onValueChange={onTemplateChange} disabled={sending}>
                <SelectTrigger className="bg-[#1a1a1a] border-gray-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="blank">New Message (blank)</SelectItem>
                  <SelectItem value="promo">Promo (from Site Settings)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {template === "promo" && (
              <div className="space-y-1.5">
                <label className="text-xs text-gray-400 uppercase tracking-wider">Language</label>
                <Select value={lang} onValueChange={onLangChange} disabled={sending}>
                  <SelectTrigger className="bg-[#1a1a1a] border-gray-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="ro">Romanian</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-gray-400 uppercase tracking-wider">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={sending}
              placeholder="Email subject"
              className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#FE4747]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-gray-400 uppercase tracking-wider">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={sending}
              rows={10}
              placeholder="Write your message…"
              className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#FE4747] resize-y"
            />
            <p className="text-xs text-gray-500">Line breaks are preserved. Plain text only — no HTML required.</p>
          </div>

          {sending && (
            <div className="bg-[#1a1a1a] border border-gray-800 rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-300 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" /> Sending…
                </span>
                <span className="text-gray-400">
                  {progress.sent + progress.failed} / {progress.total}
                </span>
              </div>
              <div className="h-2 bg-black/40 rounded overflow-hidden">
                <div
                  className="h-full bg-[#FE4747] transition-all"
                  style={{
                    width: `${progress.total ? ((progress.sent + progress.failed) / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
              <div className="flex gap-4 text-xs">
                <span className="text-green-400 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> {progress.sent} sent
                </span>
                <span className="text-red-400 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> {progress.failed} failed
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-[#111] border-t border-gray-800 px-6 py-4 flex justify-end gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={sending}
            className="text-gray-300 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!canSend}
            className="bg-[#FE4747] hover:bg-[#e63e3e] text-white disabled:opacity-50"
          >
            <Send className="w-4 h-4 mr-1.5" />
            {sending ? "Sending…" : `Send to ${uniqueRecipients.length}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
