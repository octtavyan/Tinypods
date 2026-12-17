import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const c=read('src/app/components/editorial/ConstructionPage.tsx');
assert(!c.includes('<P key={i} light>'));
assert(c.includes('pt-24 sm:pt-32'));
assert(c.includes('<ConstructionDrawing kind={s.id}/>'));
const drawing=read('src/app/components/editorial/ConstructionDrawing.tsx');
for(const kind of ['structure','insulation','cladding','windows','chassis']) assert(drawing.includes('kind==="'+kind+'"'));
const steps=read('src/app/components/editorial/HowItWorksPage.tsx');
assert(steps.includes('sm:grid-cols-2 lg:grid-cols-4'));
const links=read('src/app/content/contactLinks.ts');
for(const value of ['44.631786','26.4767031','kwqrDQ7TvqHTYuh38','61579009795373','tinypodsoffice/']) assert(links.includes(value));
for(const file of ['AboutPage','ContactPage','Footer']) {
 const s=read('src/app/components/'+file+'.tsx');
 for(const link of ['maps','facebook','instagram']) assert(s.includes('href={contactLinks.'+link+'}'));
 if(file!=='Footer') for(const link of ['waze','directions','embed']) assert(s.includes('={contactLinks.'+link+'}'));
}
console.log('PASS mobile construction contrast, five drawings, process grid, confirmed exact location and social links');


const build=read('scripts/staging-build.mjs');
assert(build.includes('!safeNavigation.has(a.href)'));
assert(build.includes('window.open=()=>null'));
assert(build.includes("connect-src 'none'"));
assert(build.includes("form-action 'none'"));
assert(build.includes('frame-src https://maps.google.com/maps https://www.google.com/maps'));
assert(!build.includes('contactLinks.whatsapp'));
for(const file of ['AboutPage','ContactPage','Footer']) {
 const s=read('src/app/components/'+file+'.tsx');
 for(const link of ['maps','facebook','instagram']) assert(s.includes('href={contactLinks.'+link+'} target="_blank" rel="noopener noreferrer"'));
}
console.log('PASS safe public navigation, new tabs, map-only iframe, blocked writes');
