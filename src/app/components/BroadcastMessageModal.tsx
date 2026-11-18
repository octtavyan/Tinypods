import { useMemo, useState } from "react";
import { X, Send, RefreshCw, CheckCircle, XCircle, Eye } from "lucide-react";
import { Button } from "./ui/button";
import { toast } from "sonner@2.0.3";
import { API_URL } from "../utils/api-url";
import { publicAnonKey } from "../utils/supabase/info";
import { useSiteSettings, getAllPromos, type PromoItem } from "../contexts/SiteSettingsContext";

interface BroadcastMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipients: string[]; // already pre-filtered opted-in emails
  excludedCount?: number;
}

type Template = "blank" | "promo";
type Lang = "en" | "ro";

const SITE_URL = "https://www.tinypods.ro";
// Email clients (Gmail/Outlook/Apple Mail) won't render SVG. We route the site's
// SVG logo through images.weserv.nl, a free image proxy that converts it to PNG.
const LOGO_SRC = "www.tinypods.ro/favicon.svg";
const LOGO_PNG_SMALL = `https://images.weserv.nl/?url=${encodeURIComponent(LOGO_SRC)}&w=144&h=144&output=png`;
const LOGO_PNG_LARGE = `https://images.weserv.nl/?url=${encodeURIComponent(LOGO_SRC)}&w=176&h=176&output=png`;
const UNSUB_LABEL = { en: "Unsubscribe", ro: "Dezabonare" } as const;
const UNSUB_NOTE = {
  en: "You received this email because you contacted TINYPODS. If you no longer wish to receive updates, click below.",
  ro: "Ai primit acest e-mail pentru că ai contactat TINYPODS. Dacă nu mai dorești să primești noutăți, apasă mai jos.",
} as const;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c)
  );
}

function unsubscribeFooter(email: string, lang: Lang) {
  const url = `${SITE_URL}/unsubscribe?email=${encodeURIComponent(email)}`;
  return `
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;text-align:center;font-family:Arial,sans-serif;">
      <p style="font-size:12px;color:#9ca3af;line-height:1.5;margin:0 0 8px 0;">
        ${UNSUB_NOTE[lang]}
      </p>
      <p style="margin:0;">
        <a href="${url}" style="font-size:12px;color:#6b7280;text-decoration:underline;">
          ${UNSUB_LABEL[lang]}
        </a>
      </p>
    </div>
  `;
}

function buildBlankHtml(subject: string, body: string, email: string, lang: Lang) {
  const safeBody = escapeHtml(body).replace(/\n/g, "<br/>");
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#ffffff;">
      <div style="background:#060606;color:#ffffff;padding:24px 20px;border-radius:8px 8px 0 0;text-align:center;">
        <a href="${SITE_URL}" style="display:inline-block;text-decoration:none;">
          <img src="${LOGO_PNG_SMALL}" alt="TINYPODS" width="48" height="48" style="display:block;width:48px;height:48px;border:0;outline:none;" />
        </a>
        <h2 style="margin:14px 0 0 0;color:#FE4747;font-size:18px;font-weight:600;font-family:'Helvetica Neue',Arial,sans-serif;">${escapeHtml(subject)}</h2>
      </div>
      <div style="background:#f9f9f9;padding:24px;border:1px solid #e0e0e0;border-radius:0 0 8px 8px;color:#333;line-height:1.6;font-size:15px;">
        ${safeBody}
        ${unsubscribeFooter(email, lang)}
      </div>
    </div>
  `;
}

function buildPromoHtml(opts: {
  headline: string;
  sub: string;
  tagline: string;
  body: string;
  footer: string;
  primaryCta: string;
  email: string;
  lang: Lang;
}) {
  const { headline, sub, tagline, body, footer, primaryCta, email, lang } = opts;
  const safeBody = escapeHtml(body).replace(/\n/g, "<br/>");
  return `
    <div style="background:#f3f4f6;padding:32px 16px;font-family:'Helvetica Neue',Arial,sans-serif;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;box-shadow:0 20px 60px -15px rgba(0,0,0,0.15);overflow:hidden;">
        <div style="background:#060606;padding:28px 24px;text-align:center;">
          <a href="${SITE_URL}" style="display:inline-block;text-decoration:none;">
            <img src="${LOGO_PNG_LARGE}" alt="TINYPODS" width="60" height="60" style="display:block;width:60px;height:60px;border:0;outline:none;" />
          </a>
        </div>
        <div style="padding:8px 36px 12px 36px;text-align:center;">
          <h1 style="margin:0;color:#0a0a0a;font-size:28px;line-height:1.15;font-weight:700;letter-spacing:-0.5px;">
            ${escapeHtml(headline)}
          </h1>
          <p style="margin:10px 0 0 0;color:#1f2937;font-size:17px;font-weight:500;line-height:1.35;">
            ${escapeHtml(sub)}
          </p>
          ${tagline ? `
            <p style="margin:18px 0 0 0;color:#2f8f6f;font-size:18px;font-style:italic;line-height:1.35;">
              “${escapeHtml(tagline)}”
            </p>
          ` : ""}
        </div>
        <div style="padding:18px 36px 4px 36px;color:#374151;font-size:15px;line-height:1.6;text-align:center;">
          ${safeBody}
        </div>
        <div style="padding:28px 36px 8px 36px;text-align:center;">
          <a href="${SITE_URL}" style="display:inline-block;background:#2f8f6f;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:16px 28px;border-radius:12px;">
            ${escapeHtml(primaryCta)}
          </a>
        </div>
        ${footer ? `
          <div style="padding:8px 36px 24px 36px;text-align:center;">
            <p style="margin:0;color:#9ca3af;font-size:11.5px;letter-spacing:0.04em;text-transform:uppercase;">
              ${escapeHtml(footer)}
            </p>
          </div>
        ` : ""}
        <div style="padding:0 36px 32px 36px;">
          ${unsubscribeFooter(email, lang)}
        </div>
      </div>
      <p style="text-align:center;margin:16px 0 0 0;font-size:11px;color:#9ca3af;font-family:Arial,sans-serif;">
        TINYPODS • <a href="${SITE_URL}" style="color:#9ca3af;text-decoration:underline;">tinypods.ro</a>
      </p>
    </div>
  `;
}

export function BroadcastMessageModal({
  isOpen,
  onClose,
  recipients,
  excludedCount = 0,
}: BroadcastMessageModalProps) {
  const { settings } = useSiteSettings();
  const allPromos = useMemo(() => getAllPromos(settings), [settings]);
  const [template, setTemplate] = useState<Template>("blank");
  const [lang, setLang] = useState<Lang>("en");
  const [promoId, setPromoId] = useState<string>(allPromos[0]?.id || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [progress, setProgress] = useState({ sent: 0, failed: 0, total: 0 });

  const selectedPromo: PromoItem | undefined = useMemo(
    () => allPromos.find((p) => p.id === promoId) || allPromos[0],
    [allPromos, promoId]
  );

  const uniqueRecipients = useMemo(() => {
    const set = new Set<string>();
    for (const r of recipients) {
      const e = (r || "").trim().toLowerCase();
      if (e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) set.add(e);
    }
    return [...set];
  }, [recipients]);

  const applyPromoTemplate = (nextLang: Lang = lang, promo: PromoItem | undefined = selectedPromo) => {
    if (!promo) return;
    const ro = nextLang === "ro";
    const headline = ro ? promo.headlineRo : promo.headlineEn;
    const sub = ro ? promo.subRo : promo.subEn;
    const body = ro ? promo.bodyRo : promo.bodyEn;
    setSubject(`${headline}${sub ? ` — ${sub}` : ""}`);
    setMessage(body);
  };

  const onTemplateChange = (v: string) => {
    const t = (v as Template) || "blank";
    setTemplate(t);
    if (t === "promo") applyPromoTemplate(lang, selectedPromo);
    else {
      setSubject("");
      setMessage("");
    }
  };

  const onLangChange = (v: string) => {
    const l = (v as Lang) || "en";
    setLang(l);
    if (template === "promo") applyPromoTemplate(l, selectedPromo);
  };

  const onPromoIdChange = (id: string) => {
    setPromoId(id);
    const p = allPromos.find((x) => x.id === id);
    if (template === "promo") applyPromoTemplate(lang, p);
  };

  const buildHtmlFor = (email: string) => {
    if (template === "promo" && selectedPromo) {
      const ro = lang === "ro";
      return buildPromoHtml({
        headline: ro ? selectedPromo.headlineRo : selectedPromo.headlineEn,
        sub: ro ? selectedPromo.subRo : selectedPromo.subEn,
        tagline: ro ? selectedPromo.taglineRo : selectedPromo.taglineEn,
        body: message.trim() || (ro ? selectedPromo.bodyRo : selectedPromo.bodyEn),
        footer: ro ? selectedPromo.footerRo : selectedPromo.footerEn,
        primaryCta: ro ? selectedPromo.primaryRo : selectedPromo.primaryEn,
        email,
        lang,
      });
    }
    return buildBlankHtml(subject.trim(), message.trim(), email, lang);
  };

  const previewHtml = useMemo(
    () => buildHtmlFor(uniqueRecipients[0] || "preview@example.com"),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [template, lang, subject, message, selectedPromo, uniqueRecipients]
  );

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

    let sent = 0;
    let failed = 0;

    for (const to of uniqueRecipients) {
      try {
        const html = buildHtmlFor(to);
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
        className="relative w-full max-w-[720px] bg-[#111] border border-gray-800 rounded-xl text-white max-h-[92vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-[#111] border-b border-gray-800 px-6 py-4 flex items-center justify-between z-10">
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
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-lg px-4 py-3 text-sm flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="text-gray-400">Recipients: </span>
              <span className="text-white">{uniqueRecipients.length}</span>
              <span className="text-gray-500"> unique valid email{uniqueRecipients.length === 1 ? "" : "s"}</span>
            </div>
            {excludedCount > 0 && (
              <span className="text-xs text-yellow-400">
                {excludedCount} opted-out lead{excludedCount === 1 ? "" : "s"} excluded
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 uppercase tracking-wider">Template</label>
              <select
                value={template}
                onChange={(e) => onTemplateChange(e.target.value)}
                disabled={sending}
                className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#FE4747]"
              >
                <option value="blank">New Message (blank)</option>
                <option value="promo">Promo Deal (from Site Settings)</option>
              </select>
            </div>
            {template === "promo" && (
              <div className="space-y-1.5">
                <label className="text-xs text-gray-400 uppercase tracking-wider">Language</label>
                <select
                  value={lang}
                  onChange={(e) => onLangChange(e.target.value)}
                  disabled={sending}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#FE4747]"
                >
                  <option value="en">English</option>
                  <option value="ro">Romanian</option>
                </select>
              </div>
            )}
          </div>

          {template === "promo" && (
            <div className="space-y-1.5">
              <label className="text-xs text-gray-400 uppercase tracking-wider">Select Promo</label>
              {allPromos.length === 0 ? (
                <p className="text-yellow-400 text-sm">No promos defined. Add one in Site Settings → Promo Modal.</p>
              ) : (
                <select
                  value={selectedPromo?.id || ""}
                  onChange={(e) => onPromoIdChange(e.target.value)}
                  disabled={sending}
                  className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#FE4747]"
                >
                  {allPromos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || "(unnamed)"} {p.enabled ? "" : "— disabled"}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {template === "promo" && (
            <div className="bg-[#0f1a14] border border-[#2f8f6f]/30 rounded-lg px-4 py-3 text-xs text-[#9ee0c2]">
              Promo uses the headline, sub-headline, tagline, CTA and footer from the selected promo in <strong>Site Settings → Promo Modal</strong>. The body below is the editable description that appears in the email.
            </div>
          )}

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
            <label className="text-xs text-gray-400 uppercase tracking-wider">
              {template === "promo" ? "Body Description" : "Message"}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={sending}
              rows={template === "promo" ? 6 : 10}
              placeholder="Write your message…"
              className="w-full bg-[#1a1a1a] border border-gray-700 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-[#FE4747] resize-y"
            />
            <p className="text-xs text-gray-500">
              Line breaks are preserved. An unsubscribe link is automatically appended to every email.
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="text-xs text-gray-400 hover:text-white inline-flex items-center gap-1.5"
              disabled={sending}
            >
              <Eye className="w-3.5 h-3.5" />
              {showPreview ? "Hide preview" : "Show email preview"}
            </button>
            {showPreview && (
              <div className="mt-2 border border-gray-700 rounded-lg overflow-hidden bg-white">
                <iframe
                  title="Email preview"
                  srcDoc={previewHtml}
                  className="w-full h-[480px] bg-white"
                />
              </div>
            )}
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
