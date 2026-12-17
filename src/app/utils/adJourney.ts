export const consentKey = 'tinypods.marketing.v1';
const touchKey = 'tinypods.campaign.v1';
const lifetime = 30 * 86400000;
export function isPublic() {
  return window.top === window && location.protocol === 'https:' &&
    ['www.tinypods.ro','tinypods.ro'].includes(location.hostname) &&
    /^\/(?:quote|models|construction|how-it-works|contact|faq|about|terms|privacy|model\/(?:bunky|nova|black-star))?\/?$/.test(location.pathname);
}
export function choice() {
  try { return localStorage.getItem(consentKey); } catch { return 'no'; }
}
export function eligible() { return isPublic() && choice() === 'yes'; }
export function clearCampaign() {
  try { localStorage.removeItem(touchKey); } catch {}
}
export function captureCampaign() {
  if (!eligible()) return;
  try {
    const params = new URLSearchParams(location.search);
    const tags: Record<string,string> = {};
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
      const value = params.get(key);
      if (value && /^[a-z][a-z0-9_-]{0,63}$/i.test(value) && !/\d{7}/.test(value)) tags[key]=value;
    }
    if (!tags.utm_source) return;
    const previous = attribution();
    const referrer = document.referrer ? new URL(document.referrer).hostname : '';
    const touch = { ...tags, at:Date.now(), path:location.pathname, referrer };
    localStorage.setItem(touchKey,JSON.stringify({first:previous?.first || touch,last:touch}));
  } catch {}
}
export function attribution() {
  if (!eligible()) return;
  try {
    const data = JSON.parse(localStorage.getItem(touchKey) || 'null');
    if (!data || Date.now()-data.first.at >= lifetime) { clearCampaign(); return; }
    const clean = (t:any) => {
      if (!Number.isFinite(t.at) || t.at>Date.now() || !/^\/[a-z/-]{0,60}$/.test(t.path)) throw Error();
      const tags: Record<string,string> = {};
      for (const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'])
        if (typeof t[k]==='string' && /^[a-z][a-z0-9_-]{0,63}$/i.test(t[k]) && !/\d{7}/.test(t[k])) tags[k]=t[k];
      return {...tags,at:t.at,path:t.path,referrer:/^[a-z0-9.-]{0,253}$/i.test(t.referrer)?t.referrer:''};
    };
    return {first:clean(data.first),last:clean(data.last)};
  } catch { return; }
}
export function canonicalModel(value='') {
  const name=value.toLowerCase().replace(/[ _-]/g,'');
  return name==='bunky'||name==='bunkie'?'bunkie':name==='blackstar'||name==='nova'?name:'unspecified';
}
export function languageParam() {
  const value=new URLSearchParams(location.search).get('lang');
  return value==='ro'||value==='en' ? value : undefined;
}
export function replacePath(path:string) {
  history.replaceState(history.state,'',path+location.search+location.hash);
}

export type QuoteLocale='en'|'ro'|'sk'|'cs'|'pl';
export function quoteLocale():QuoteLocale {const l=new URLSearchParams(location.search).get('lang');return l==='ro'||l==='sk'||l==='cs'||l==='pl'?l:'en';}
