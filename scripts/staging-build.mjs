import {readFileSync,writeFileSync,existsSync,renameSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
if(process.env.CF_PAGES!=='1'||process.env.CF_PAGES_BRANCH!=='tinypods/ads-mvp-v6-1')throw Error('Preview branch only');
// Browser mock intercepts only synthetic enquiry; no production writes, no external communications.
const mock=String.raw`
import { contactLinks } from "./app/content/contactLinks";
const safeNavigation = new Set([contactLinks.maps,contactLinks.directions,contactLinks.waze,contactLinks.facebook,contactLinks.instagram,contactLinks.whatsapp]);
const receipts=new Set();let retries=0;let lost=new URLSearchParams(location.search).get('staging_retry')==='1';
const panel=document.createElement('div');panel.id='staging-status';panel.setAttribute('role','status');Object.assign(panel.style,{position:'fixed',bottom:'0',left:'0',right:'0',zIndex:'2147483647',background:'#182723',color:'#fff',font:'12px system-ui',padding:'8px',textAlign:'center',pointerEvents:'none'});document.body.appendChild(panel);
const update=()=>{panel.textContent='TINYPODS TEST ONLY • Mock accepted: '+receipts.size+' • Retries: '+retries+' • No real email, automatic WhatsApp or ads';};update();
window.fetch=async (input,init)=>{const req=new Request(typeof input==='string'?new URL(input,location.href):input,init);const url=new URL(req.url);const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});if(url.origin!==location.origin||url.pathname!=='/api/enquiry'||req.method!=='POST')return reply({accepted:false},403);const x=await req.json();if(!x.id||!x.name||!x.email||!x.phone)return reply({accepted:false},400);if(new URLSearchParams(location.search).get('staging_fail')==='1')return reply({accepted:false},503);if(receipts.has(x.id)){retries++;update();return reply({accepted:true,id:x.id,duplicate:true});}receipts.add(x.id);update();if(lost){lost=false;throw new TypeError('Simulated lost response');}return reply({accepted:true,id:x.id});};
window.open=()=>null;document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('a[href]'):null;if(a&&new URL(a.href,location.href).origin!==location.origin&&!safeNavigation.has(a.href)){e.preventDefault();e.stopImmediatePropagation();}},true);
`;
renameSync('src/main.tsx','src/staging-app.tsx');writeFileSync('src/staging-mock.ts',mock);writeFileSync('src/main.tsx',"import './staging-mock';\nimport './staging-app';\n");writeFileSync('src/styles/fonts.css','/* Preview uses local system fonts */\n');
const result=spawnSync('pnpm',['build'],{stdio:'inherit',env:{...process.env,VITE_ADS_ENABLED:'false',VITE_CHATGPT_PIXEL_ID:'',VITE_TURNSTILE_SITE_KEY:'',VITE_ENQUIRY_ENDPOINT:''}});if(result.status!==0)throw Error('Vite build failed');assert.ok(existsSync('dist/index.html'));
for(const f of readdirSync('dist/assets').filter(x=>x.endsWith('.js'))){const s=readFileSync('dist/assets/'+f,'utf8');assert.ok(!/https:\/\/[a-z0-9]+\.supabase\.co/.test(s),'Production Supabase URL in bundle');assert.ok(!s.includes('make-server-c6f59878'),'Edge function in bundle');}
const csp="default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://res.cloudinary.com; font-src 'self' data:; media-src 'self' blob: https://res.cloudinary.com; object-src 'none'; frame-src https://maps.google.com/maps https://www.google.com/maps; frame-ancestors 'none'; form-action 'none'; base-uri 'self'; worker-src 'none'";
writeFileSync('dist/_headers','/*\n  Content-Security-Policy: '+csp+'\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n');writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n');writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');console.log('PASS static preview: production backend excluded, ads and external writes blocked; owner-confirmed public navigation and Google map preview allowed');


