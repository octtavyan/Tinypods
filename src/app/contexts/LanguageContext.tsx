import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { track } from '../utils/analytics';
import { translations, Language, TranslationKey } from '../utils/translations';
import { getSiteLocale, parseLocale, localize, type SiteLocale } from '../utils/siteLocale';
interface LanguageContextType {
  language: Language; // existing EN/RO content and form compatibility
  locale: SiteLocale;
  setLanguage: (lang: SiteLocale) => void;
  t: (key: TranslationKey) => string;
}
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<SiteLocale>(getSiteLocale);
  const language: Language = locale === 'ro' ? 'ro' : 'en';
  useEffect(() => {
    const sync = () => {
      const explicit = parseLocale(new URLSearchParams(location.search).get('lang'));
      if (explicit) setLocale(explicit);
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    try { localStorage.setItem('language',locale); } catch {}
    window.dispatchEvent(new Event('tinypods:locale'));
  }, [locale]);
  const setLanguage = (lang: SiteLocale) => {
    if (lang !== locale) track("language_change", { to: lang });
    setLocale(lang);
    const url = new URL(location.href);
    url.searchParams.set('lang',lang);
    history.replaceState(history.state,'',url.href);
  };
  const t = (key: TranslationKey) => localize(locale, translations.en[key] || key, translations.ro[key]);
  return <LanguageContext.Provider value={{language, locale, setLanguage, t}}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
}
