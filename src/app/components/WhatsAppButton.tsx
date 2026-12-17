import { localize } from "../utils/siteLocale";
import { track } from "../utils/analytics";
import { MessageCircle } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";

export function WhatsAppButton() {
  const { language , locale} = useLanguage();
  
  const handleClick = () => {
    track("whatsapp_click");
    const phoneNumber = "40752109002"; // Remove + and spaces for URL
    const message = localize(locale, "Hello, I am interested in one of your tiny homes!", "Bună ziua, sunt interesat de una dintre casele dumneavoastră modulare!");
    
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
      {/* Text Label - Just text with shadow for visibility on any background */}
      <p className="text-white font-['Manrope','Inter',sans-serif] font-medium text-[14px] whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
        {localize(locale, 'Questions?', 'Ai întrebări?')}
      </p>
      
      {/* WhatsApp Button */}
      <button
        onClick={handleClick}
        className="bg-[#25D366] hover:bg-[#20BA5A] text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 group"
        aria-label="Contact us on WhatsApp"
      >
        <MessageCircle className="w-7 h-7" />
        
        {/* Tooltip on hover */}
        <div className="absolute right-full mr-3 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          {localize(locale, 'Chat on WhatsApp', 'Discută pe WhatsApp')}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-0 h-0 border-t-4 border-t-transparent border-b-4 border-b-transparent border-l-4 border-l-gray-900" />
        </div>
      </button>
    </div>
  );
}