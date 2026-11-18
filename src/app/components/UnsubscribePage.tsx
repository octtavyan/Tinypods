import { useEffect, useState } from "react";
import { CheckCircle, AlertTriangle } from "lucide-react";
import { API_URL } from "../utils/api-url";
import { publicAnonKey } from "../utils/supabase/info";
import { useLanguage } from "../contexts/LanguageContext";

const ADMIN_EMAIL = "octavian.dumitrescu@gmail.com";

const COPY = {
  en: {
    titleOk: "You've been unsubscribed",
    bodyOk: "We won't send you any further broadcast emails. If this was a mistake, just reply to any previous email and we'll opt you back in.",
    titleErr: "Something went wrong",
    bodyErr: "We couldn't record your request automatically. Please reply to the email you received with the word \"UNSUBSCRIBE\" and we'll remove you manually.",
    titleMissing: "No email provided",
    bodyMissing: "This unsubscribe link is missing the email address. Please open it from the email you received.",
    backHome: "Back to tinypods.ro",
  },
  ro: {
    titleOk: "Te-ai dezabonat cu succes",
    bodyOk: "Nu îți vom mai trimite e-mailuri promoționale. Dacă a fost o greșeală, răspunde la orice e-mail anterior și te vom reabona.",
    titleErr: "Ceva nu a funcționat",
    bodyErr: "Nu am putut înregistra cererea automat. Te rugăm să răspunzi la e-mailul primit cu cuvântul \"DEZABONARE\" și te vom scoate manual.",
    titleMissing: "Niciun e-mail furnizat",
    bodyMissing: "Acest link de dezabonare nu conține adresa de e-mail. Te rugăm să îl deschizi din e-mailul primit.",
    backHome: "Înapoi la tinypods.ro",
  },
} as const;

export function UnsubscribePage() {
  const { language } = useLanguage();
  const t = COPY[language === "ro" ? "ro" : "en"];

  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">("loading");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get("email") || "").trim().toLowerCase();
    if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      setState("missing");
      return;
    }
    setEmail(raw);

    (async () => {
      const when = new Date().toLocaleString("en-GB", { timeZone: "Europe/Bucharest" });
      const html = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
          <div style="background:#FE4747;color:#fff;padding:16px 20px;border-radius:8px 8px 0 0;">
            <h2 style="margin:0;font-size:18px;">🚫 Unsubscribe Request</h2>
          </div>
          <div style="background:#f9f9f9;padding:20px;border:1px solid #e0e0e0;border-top:none;border-radius:0 0 8px 8px;color:#333;font-size:14px;line-height:1.6;">
            <p style="margin:0 0 12px 0;">A recipient just clicked the unsubscribe link in a broadcast email.</p>
            <table style="width:100%;border-collapse:collapse;margin-top:8px;">
              <tr>
                <td style="padding:6px 0;color:#666;width:120px;">Email:</td>
                <td style="padding:6px 0;color:#111;font-weight:bold;">${raw}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;color:#666;">Time:</td>
                <td style="padding:6px 0;color:#111;">${when} (Bucharest)</td>
              </tr>
            </table>
            <p style="margin-top:16px;color:#666;font-size:13px;">
              Open the Leads admin panel and tick the <strong>Opt-out</strong> checkbox next to this lead so they're excluded from future broadcasts.
            </p>
          </div>
        </div>
      `;

      try {
        const res = await fetch(`${API_URL}/send-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            to: ADMIN_EMAIL,
            subject: `🚫 Unsubscribe request: ${raw}`,
            html,
          }),
        });
        setState(res.ok ? "ok" : "error");
      } catch {
        setState("error");
      }
    })();
  }, []);

  const Title = state === "ok" ? t.titleOk : state === "missing" ? t.titleMissing : state === "error" ? t.titleErr : "";
  const Body = state === "ok" ? t.bodyOk : state === "missing" ? t.bodyMissing : state === "error" ? t.bodyErr : "";

  return (
    <div className="min-h-screen bg-[#f3f4f6] flex items-center justify-center p-4">
      <div className="w-full max-w-[480px] bg-white rounded-[18px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] p-8 sm:p-10 text-center">
        {state === "loading" ? (
          <>
            <div className="w-10 h-10 mx-auto mb-4 rounded-full border-2 border-gray-200 border-t-[#2f8f6f] animate-spin" />
            <p className="text-gray-600">…</p>
          </>
        ) : (
          <>
            <div
              className={`w-12 h-12 mx-auto mb-5 rounded-full flex items-center justify-center ${
                state === "ok" ? "bg-[#e8f5f0] text-[#2f8f6f]" : "bg-red-50 text-red-500"
              }`}
            >
              {state === "ok" ? <CheckCircle className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
            </div>
            <h1 className="text-black mb-2" style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.2 }}>
              {Title}
            </h1>
            {email && state === "ok" && (
              <p className="text-gray-500 mb-3" style={{ fontSize: 14 }}>
                {email}
              </p>
            )}
            <p className="text-gray-600 mb-6" style={{ fontSize: 14, lineHeight: 1.55 }}>
              {Body}
            </p>
            <a
              href="https://www.tinypods.ro/"
              className="inline-block bg-[#2f8f6f] hover:bg-[#267559] text-white rounded-[12px] px-6 py-3 transition-colors"
              style={{ fontSize: 14, fontWeight: 600 }}
            >
              {t.backHome}
            </a>
          </>
        )}
      </div>
    </div>
  );
}
