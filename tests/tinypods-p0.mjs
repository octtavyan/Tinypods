// Run from the repository root with Node 22.13+ (no live integrations).
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto as crypto} from 'node:crypto';
const memory=new Map(),rows=new Map(),requests=[],events=[];
let fail=false, lost=false, emailOK=true;
const location=new URL('https://www.tinypods.ro/model/bunkie?lang=ro&utm_source=chatgpt&utm_campaign=ro_bunkie&utm_term=bad%40address.com#quote');
const window={fbq:(...args)=>events.push(args)};
window.top=window;
const db={from:()=>({
  async upsert(row,opts){
    assert.equal(opts.ignoreDuplicates,true);
    if(fail)return {error:{message:'simulated outage'}};
    if(!rows.has(row.key))rows.set(row.key,JSON.parse(JSON.stringify(row.value)));
    if(lost){lost=false;throw Error('timeout');}
    return {error:null};
  },
  update(row){
    let id;
    return {eq(k,v){if(k==='key')id=v;return this;},is(k){if(k==='value->>optedOut')rows.set(id,row.value);return this;}};
  }
})};
const ctx=vm.createContext({crypto,TextEncoder,URL,URLSearchParams,window,location,
  history:{state:{},replaceState(_,__,v){location.href=new URL(v,location).href;}},
  localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},
  document:{referrer:''},console:{log(){},warn(){},error(){}},AbortController,
  setTimeout:(f,n)=>{if(n<5000)queueMicrotask(f);},clearTimeout(){},
  API_URL:'https://mock.invalid',publicAnonKey:'mock',supabase:db,
  resetEdgeFunctionStatus(){},isEdgeFunctionDown:()=>false,setEdgeFunctionStatus(){},
  async fetch(url){requests.push(url);return {ok:emailOK,status:emailOK?200:500,json:async()=>({sent:true}),text:async()=>''};}
});
for(const name of ['adJourney','analytics','send-email']){
  const code=readFileSync('src/app/utils/'+name+'.ts','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
  vm.runInContext(stripTypeScriptTypes(code),ctx);
}
const a=ctx;
assert.equal(a.languageParam(),'ro');
a.replacePath('/model/bunky');
assert.equal(location.hash,'#quote');
assert.equal(location.searchParams.get('utm_source'),'chatgpt');
a.captureCampaign();a.page();assert.equal(memory.size,0);assert.equal(events.length,0);
memory.set('tinypods.marketing.v1','yes');
for(const host of ['www.figma.com','foo.figma.site','tinypods.ro.example.org','localhost']){
  location.hostname=host;assert.equal(a.eligible(),false);
}
location.hostname='www.tinypods.ro';
window.top={};assert.equal(a.eligible(),false);window.top=window;
for(const path of ['/admin','/ro/admin','/test-connection','/unsubscribe']){
  location.pathname=path;assert.equal(a.eligible(),false);
}
location.pathname='/model/bunky';a.page();a.page();a.modelView('bunky');a.modelView('bunky');
assert.equal(events.filter(x=>x[1]==='PageView').length,1);
assert.equal(events.filter(x=>x[1]==='ViewContent').length,1);
assert.equal(a.attribution().first.utm_term,undefined);
location.search='?utm_source=instagram';a.captureCampaign();
location.search='';a.captureCampaign();
assert.equal(a.attribution().first.utm_source,'chatgpt');assert.equal(a.attribution().last.utm_source,'instagram');
for(const [modelName,key] of [['Bunkie','bunkie'],['Black Star','blackstar'],['Nova','nova']]){
  for(const language of ['ro','en']){
    const data={name:'Test',email:'test@example.invalid',modelName,language,addons:['demo'],location:'Test'};
    const size=rows.size,count=requests.length;
    const run=language==='ro'?a.sendContactMessage:a.sendConfigureRequest;
    const [one,two]=await Promise.all([run(data),run(data)]);
    assert.ok(one.success);assert.equal(one.leadId,two.leadId);
    assert.equal(rows.size,size+1);assert.equal(requests.length,count+2);
    const row=rows.get(one.leadId);assert.equal(row.modelKey,key);assert.equal(row.language,language);
    assert.equal(row.attribution.last.utm_source,'instagram');
  }
}
memory.set('tinypods.marketing.v1','no');a.clearCampaign();
const data={name:'Example',email:'test@example.invalid'};
fail=true;const count=requests.length;
assert.equal((await a.sendContactMessage(data)).success,false);assert.equal(requests.length,count);
fail=false;lost=true;emailOK=false;
const saved=await a.sendContactMessage(data);assert.equal(saved.success,true);assert.equal(saved.emailSent,false);
assert.equal(rows.size,7);assert.equal(rows.get(saved.leadId).attribution,undefined);
assert.equal(rows.get(saved.leadId).modelKey,'unspecified');
assert.notEqual((await a.sendContactMessage(data)).leadId,saved.leadId);
assert.equal(events.filter(x=>x[1]==='Lead').length,0);
console.log('PASS: routing, consent, attribution, model matrix, duplicate and failed saves, notifications, retries');
