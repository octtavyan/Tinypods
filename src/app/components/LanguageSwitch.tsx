import { useLanguage } from '../contexts/LanguageContext';
import { Globe } from 'lucide-react';

export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ro' : 'en');
  };

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-200 border border-white/20"
      aria-label="Switch Language"
    >
      <Globe className="w-4 h-4" />
      <span className="font-['Manrope','Inter',sans-serif] font-medium text-[14px]">
        {language === 'en' ? 'Language: EN' : 'Limba: RO'}
      </span>
    </button>
  );
}
