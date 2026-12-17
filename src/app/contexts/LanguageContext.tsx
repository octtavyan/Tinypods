import {languageParam, quoteLocale} from "../utils/adJourney";
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { track } from '../utils/analytics';
import { translations, Language, TranslationKey } from '../utils/translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const explicit = languageParam();
    if (explicit) return explicit;
    try { return localStorage.getItem('language') === 'ro' ? 'ro' : 'en'; }
    catch { return 'en'; }
  });

  useEffect(() => {
    const sync = () => {
      const explicit = languageParam();
      if (explicit) setLanguageState(explicit);
    };
    window.addEventListener('popstate',sync);
    return () => window.removeEventListener('popstate',sync);
  }, []);
  useEffect(() => {
    if (/^\/quote\/?$/.test(location.pathname)) { document.documentElement.lang=quoteLocale(); return; }
    document.documentElement.lang = language;
    try { localStorage.setItem('language',language); } catch {}
  }, [language]);

  const setLanguage = (lang: Language) => {
    if (lang !== language) track("language_change", { to: lang });
    setLanguageState(lang);
    const url=new URL(location.href);
    url.searchParams.set('lang',lang);
    history.replaceState(history.state,'',url.href);
  };

  const t = (key: TranslationKey): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
