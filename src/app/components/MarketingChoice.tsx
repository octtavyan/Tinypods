import {useEffect,useState} from 'react';
import {useLanguage} from '../contexts/LanguageContext';
import {choice,clearCampaign,consentKey,isPublic,eligible} from '../utils/adJourney';
import {page} from '../utils/analytics';

let started=false;
function start() {
  if (!eligible()) return;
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
  page();
  window.dispatchEvent(new Event("tinypods:ready"));
  if (!w.hj) {
    w.hj=function(...args:any[]) { (w.hj.q ||= []).push(args); };
    w._hjSettings={hjid:6627620,hjsv:6};
    const js=document.createElement('script');
    js.async=true;
    js.src='https://static.hotjar.com/c/hotjar-6627620.js?sv=6';
    document.head.appendChild(js);
  }
}
export function MarketingChoice({active}:{active:boolean}) {
  const {language}=useLanguage();
  const ro=language==='ro';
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
      if(value==='yes' && v==='no') (window as any).fbq?.('consent','revoke');
    } catch {}
    try { localStorage.setItem(consentKey,v); } catch { setValue('no');setOpen(false);return; }
    if(v==='no') clearCampaign();
    setValue(v);setOpen(false);
  }
  return <aside className="fixed bottom-3 left-3 z-[100] max-w-[calc(100vw-24px)] rounded-xl bg-white text-black shadow-lg">
    {!open && (value==='yes'||value==='no') ?
      <button type="button" className="p-3 text-xs" onClick={()=>setOpen(true)}>{ro?'Preferințe cookie':'Cookie settings'}</button> :
      <div className="max-w-sm p-4 text-sm" role="region" aria-label="Cookies">
        <p>{ro?'Putem folosi Meta Pixel pentru publicitate și Hotjar pentru analiza utilizării? Poți cere o ofertă și dacă refuzi.':'May we use Meta Pixel for advertising and Hotjar for usage analytics? You can request a quote either way.'}</p>
        <a className="underline" href="/privacy" target="_blank" rel="noopener noreferrer">{ro?'Confidențialitate':'Privacy'}</a>
        <div className="mt-2 flex gap-2">{['no','yes'].map(v=><button type="button" className="flex-1 rounded border p-3" key={v} onClick={()=>choose(v)}>{v==='yes'?"Accept":(ro?'Refuz':'Decline')}</button>)}</div>
      </div>}
  </aside>;
}
