import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

if (process.env.CF_PAGES !== '1' || process.env.CF_PAGES_BRANCH !== 'tinypods/ads-mvp-v6-1') {
  throw new Error('Staging build allowed only on Cloudflare Pages v6.1 development branch');
}
const mock = String.raw`
const rows = new Map();
const counters = { leads: 0, retries: 0, notifications: 0, blocked: 0 };
let simulateLost = new URLSearchParams(location.search).get('staging_retry') === '1';
const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}});
const update = () => {
  const panel = document.getElementById('staging-status');
  if (panel) panel.textContent = 'TINYPODS TEST ONLY • Isolated leads: ' + counters.leads + ' • Retried: ' + counters.retries + ' • Notifications suppressed: ' + counters.notifications + ' • No real enquiries';
};
const nova = {id:'nova-detail',slug:'nova',nameEn:'Nova',nameRo:'Nova',enabled:true,order:2,size:'32 m² external footprint',dimensions:'',descriptionEn:'Modular tiny home',descriptionRo:'Casă modulară compactă',cardImageUrl:''};
rows.set('models:registry', {models:[nova]});
for (const [id, price, name] of [['bunky-detail','€28,000','Bunkie'],['black-star-detail','€45,000','Black Star'],['nova-detail','€49,000','Nova']]) {
  const common={turnkeyPriceVat:price,specApproved:false,turnkeyPriceApproved:false,vatTreatment:'included'};
  rows.set('section:'+id+':model-details',{sectionName:'Model Details',content_en:{...common,heading:name},content_ro:{...common,heading:name}});
}
const filterRows = (url) => {
  const key=url.searchParams.get('key');
  let result=[...rows].map(([key,value])=>({key,value}));
  if (key?.startsWith('eq.')) result=result.filter(r=>r.key===key.slice(3));
  if (key?.startsWith('like.')) result=result.filter(r=>r.key.startsWith(key.slice(5).replace(/[%*]$/,'')));
  return result;
};
window.fetch = async (input, init) => {
  const req = new Request(input,init);
  const u = new URL(req.url);
  const method=req.method;
  if (u.hostname !== 'tinypods-preview.supabase.co') {counters.blocked++;update();return json({error:'External connection blocked in staging'},403);}
  if (u.pathname === '/rest/v1/kv_store_c6f59878') {
    if (method === 'GET' || method === 'HEAD') {
      let result=filterRows(u);
      if (u.searchParams.get('select')==='value') result=result.map(r=>({value:r.value}));
      return json(result);
    }
    if (method === 'POST') {
      const body=await req.json();
      const batch=Array.isArray(body)?body:[body];
      if (!batch.every(r=>typeof r.key==='string' && r.key.startsWith('lead:'))) return json({error:'Only synthetic lead writes permitted'},403);
      for(const row of batch) {
        if (rows.has(row.key)) {counters.retries++;continue;}
        // Never retain contact details in the mock, only the synthetic record metadata.
        rows.set(row.key,{modelKey:row.value?.modelKey,language:row.value?.language,status:'new',emailSent:false});
        counters.leads++;
      }
      update();
      if(simulateLost){simulateLost=false;throw new TypeError('Simulated lost save response');}
      return new Response(null,{status:201});
    }
    if(method==='PATCH') return new Response(null,{status:204});
    return json({error:'Write blocked'},403);
  }
  if (u.pathname.startsWith('/functions/v1/make-server-c6f59878/')) {
    const path=u.pathname.split('/make-server-c6f59878')[1];
    if (path==='/health') return json({ok:true,staging:true});
    if (path==='/version') return json({version:'staging-v1'});
    if (path==='/send-email'||path==='/notify-whatsapp') {
      counters.notifications++;update();
      return json({sent:false,staging:true,error:'Outbound notification intentionally suppressed'},503);
    }
    if (method==='GET') return json({error:'Use isolated data fallback'},404);
    return json({error:'Edge write blocked'},403);
  }
  return json({error:'Authentication, storage and unrecognized endpoints blocked'},403);
};
window.open=()=>{counters.blocked++;update();return null;};
document.addEventListener('click', e=>{
  const anchor=e.target instanceof Element?e.target.closest('a[href]'):null;
  if (!anchor) return;
  const url=new URL(anchor.href,location.href);
  if(url.origin!==location.origin){e.preventDefault();e.stopImmediatePropagation();counters.blocked++;update();}
},true);
const panel=document.createElement('div');
panel.id='staging-status';
panel.setAttribute('role','status');
Object.assign(panel.style,{position:'fixed',bottom:'0',left:'0',right:'0',zIndex:'2147483647',background:'#182723',color:'#fff',font:'12px system-ui',padding:'8px',textAlign:'center',pointerEvents:'none'});
document.body.appendChild(panel);update();
Object.defineProperty(window,'__TINYPODS_STAGING__',{value:Object.freeze({ get stats(){return {...counters};} }), writable:false});
`;
const main='src/main.tsx';
assert.ok(readFileSync(main,'utf8').includes('ReactDOM.createRoot'));
assert.ok(!existsSync('src/staging-app.tsx'));
renameSync(main,'src/staging-app.tsx');
writeFileSync('src/staging-mock.ts', mock);
writeFileSync(main, "import './staging-mock';\nimport './staging-app';\n");
for (const p of ['src/app/utils/supabase/info.tsx','utils/supabase/info.tsx']) {
  assert.ok(existsSync(p));
  writeFileSync(p,'export const projectId = "tinypods-preview";\nexport const publicAnonKey = "staging-only-not-a-real-key";\n');
}
writeFileSync('src/app/components/ResourceHints.tsx','export function ResourceHints(){return null;}\n');
writeFileSync('src/styles/fonts.css', '/* Staging uses system font fallbacks; remote fonts are deliberately blocked. */\n');
const result=spawnSync('pnpm',['build'],{stdio:'inherit'});
if(result.status!==0) throw new Error('Staging Vite build failed');
assert.ok(existsSync('dist/index.html'));
const csp="default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'self'; worker-src 'none'";
writeFileSync('dist/_headers', '/*\n  Content-Security-Policy: '+csp+'\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n');
writeFileSync('dist/_redirects','/* /index.html 200\n');
writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n');
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
console.log('STAGING_BUILD_READY; mock backend only, external connections blocked, noindex');
