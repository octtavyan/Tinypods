import {useEffect,useState} from 'react';
import {useLanguage} from '../contexts/LanguageContext';
import {choice,clearCampaign,consentKey,isPublic,eligible} from '../utils/adJourney';
import quoteCopy from '../content/quote-locales.json';
import {quoteLocale} from './InternationalQuote';
import {page} from '../utils/analytics';

let started=false;
function start() {
  if (!eligible() || import.meta.env.VITE_ADS_ENABLED !== 'true') return;
  started=true;
  const w = window as any;
  if (!w.fbq) {
    const fb:any = function(...args:any[]) {
      if (!eligible() && args[0]!=='consent') return;
      if (fb.callMethod) fb.callMethod.apply(fb,args);
      else fb.queue.push(args);
    };
    w.fbq=w._fbq=fb;
    fb.push=fb;
    fb.loaded=true;
    fb.version='2.0';
    fb.queue=[];
    const js=document.createElement('script');
    js.async=true;
    js.src='https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(js);
    fb('set','autoConfig',false,'1080502560385030');
    fb('init','1080502560385030');
  }
  const pixelId=import.meta.env.VITE_CHATGPT_PIXEL_ID;
  if(pixelId&&!w.oaiq){const q:any=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;q('consent',false);q('init',{pixelId});q('consent',true);const script=document.createElement('script');script.async=true;script.src='https://bzrcdn.openai.com/sdk/oaiq.min.js';document.head.appendChild(script);}
  page();window.dispatchEvent(new Event('tinypods:ready'));
}
export function MarketingChoice({active}:{active:boolean}) {
  const {language}=useLanguage();
  const ro=language==='ro';
  const localized=/^\/quote\/?$/.test(location.pathname)?quoteCopy[quoteLocale()]:null;
  const [value,setValue]=useState(choice);
  const [open,setOpen]=useState(false);
  const [path,setPath]=useState(location.pathname);
  useEffect(()=>{
    function refresh(){
      setPath(location.pathname);
      if(active && eligible()) { try { start(); } catch { /* Optional analytics */ } }
      else {
        page();
        if (started && (!isPublic() || choice()!=="yes")) location.reload();
      }
    }
    function sync(e:StorageEvent) {
      if(e.key!==consentKey && e.key!==null) return;
      setValue(choice());
      if(choice()!=='yes') clearCampaign();
      refresh();
    }
    refresh();
    window.addEventListener('storage',sync);
    window.addEventListener('popstate',refresh);
    return ()=>{window.removeEventListener('storage',sync);window.removeEventListener('popstate',refresh);};
  },[active,value,path]);
  if(!active || !isPublic()) return null;
  function choose(v:string) {
    try {
      if(value==='yes' && v==='no') { (window as any).fbq?.('consent','revoke'); (window as any).oaiq?.('consent',false); }
    } catch {}
    try { localStorage.setItem(consentKey,v); } catch { setValue('no');setOpen(false);return; }
    if(v==='no') clearCampaign();
    setValue(v);setOpen(false);
  }
  return <aside className="fixed bottom-3 left-3 z-[100] max-w-[calc(100vw-24px)] rounded-xl bg-white text-black shadow-lg">
    {!open && (value==='yes'||value==='no') ?
      <button type="button" className="p-3 text-xs" onClick={()=>setOpen(true)}>{localized?.cookie??(ro?'Preferințe cookie':'Cookie settings')}</button> :
      <div className="max-w-sm p-4 text-sm" role="region" aria-label="Cookies">
        <p>{localized?.marketing??(ro?'Putem folosi Meta Pixel și ChatGPT Ads Pixel pentru măsurarea publicității? Poți cere o ofertă și dacă refuzi.':'May we use Meta Pixel and ChatGPT Ads Pixel for advertising measurement? You can request a quote either way.')}</p>
        <a className="underline" href={"/privacy?lang="+(localized?(quoteLocale()==="ro"?"ro":"en"):language)} target="_blank" rel="noopener noreferrer">{localized?.privacyLink??(ro?'Confidențialitate':'Privacy')}</a>
        <div className="mt-2 flex gap-2">{['no','yes'].map(v=><button type="button" className="flex-1 rounded border p-3" key={v} onClick={()=>choose(v)}>{v==="yes"?(localized?.accept??"Accept"):(localized?.decline??(ro?"Refuz":"Decline"))}</button>)}</div>
      </div>}
  </aside>;
}
