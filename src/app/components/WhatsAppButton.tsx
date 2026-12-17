import { localize } from "../utils/siteLocale";
import { track } from "../utils/analytics";
import { MessageCircle } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { contactLinks } from "../content/contactLinks";
import { isPreview } from "../utils/enquiry-verification";

export function WhatsAppButton() {
  const { locale } = useLanguage();
  return (
    <div className={`fixed ${isPreview() ? "bottom-16" : "bottom-6"} right-4 sm:right-6 z-50 flex items-center gap-2`}>
      <p className="bg-white border border-black/10 rounded-full px-3 py-1.5 text-[#171717] font-sans font-medium text-[13px] whitespace-nowrap shadow-sm">
        {localize(locale, 'Questions?', 'Ai întrebări?')}
      </p>
      <a href={contactLinks.whatsapp} target="_blank" rel="noopener noreferrer"
        onClick={() => track("whatsapp_click")}
        className="bg-[#128C46] hover:bg-[#087638] text-white w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
        aria-label={localize(locale,"Contact us on WhatsApp","Contactați-ne pe WhatsApp")}>
        <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true"/>
      </a>
    </div>
  );
}
