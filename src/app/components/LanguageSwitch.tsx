import { useLanguage } from '../contexts/LanguageContext';
import { Globe } from 'lucide-react';

export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ro' : 'en');
  };

  return (
    <div className="relative flex items-center gap-1">
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 min-h-[40px] bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-200 border border-white/20"
      aria-label={language === 'en' ? 'Switch language to Romanian' : 'Schimbă limba în engleză'}
    >
      <Globe className="w-4 h-4" />
      <span className="font-['Manrope','Inter',sans-serif] font-medium text-[14px]">
        <span className="hidden sm:inline lg:hidden xl:inline">{language === 'en' ? 'Language: ' : 'Limba: '}</span>{language === 'en' ? 'EN' : 'RO'}
      </span>
    </button>
    <details className="relative text-white text-xs">
      <summary className="cursor-pointer px-2 py-2" aria-label="International guides">SK · CZ · PL</summary>
      <div className="absolute right-0 top-full z-[100] min-w-[145px] rounded-lg bg-[#202321] p-3 shadow-lg flex flex-col gap-3">
      <a href="/international/sk/" lang="sk">Slovenčina</a>
      <a href="/international/cs/" lang="cs">Čeština</a>
      <a href="/international/pl/" lang="pl">Polski</a>
      <a href="/international/ro/" lang="ro">Română · ghid</a>
      <a href="/international/en/" lang="en">English · guide</a>
      </div>
    </details>
    </div>
  );
}
