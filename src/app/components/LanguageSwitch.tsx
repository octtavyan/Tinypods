import { useLanguage } from '../contexts/LanguageContext';
import { Globe } from 'lucide-react';
import { useRef } from 'react';
import { type SiteLocale } from '../utils/siteLocale';
const options: { id: SiteLocale; code: string; label: string }[] = [
  {id:'en',code:'EN',label:'English'}, {id:'ro',code:'RO',label:'Română'},
  {id:'sk',code:'SK',label:'Slovenčina'}, {id:'cs',code:'CZ',label:'Čeština'}, {id:'pl',code:'PL',label:'Polski'},
];
const labels = { en:'Language: ', ro:'Limba: ', sk:'Jazyk: ', cs:'Jazyk: ', pl:'Język: ' };
export function LanguageSwitch() {
  const { locale, setLanguage } = useLanguage();
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={menu} className="relative" onKeyDown={e=>{ if(e.key==='Escape' && menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}>
      <summary className="list-none cursor-pointer [&::-webkit-details-marker]:hidden flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 min-h-[40px] bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-200 border border-white/20" aria-label={labels[locale].replace(': ','')}>
        <Globe className="w-4 h-4" />
        <span className="font-['Manrope','Inter',sans-serif] font-medium text-[14px]">
          <span className="hidden sm:inline lg:hidden xl:inline">{labels[locale]}</span>{options.find(x=>x.id===locale)?.code}
        </span>
      </summary>
      <div className="absolute right-0 top-full z-[100] min-w-[145px] rounded-lg bg-[#202321] p-2 shadow-lg flex flex-col">
        {options.map(o=><a href={location.pathname+"?lang="+o.id} key={o.id} lang={o.id} hrefLang={o.id} aria-current={o.id===locale?"true":undefined} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();setLanguage(o.id);if(menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}} className="px-3 py-2 text-left text-white text-sm rounded hover:bg-white/10">{o.label}</a>)}
      </div>
    </details>
  );
}
