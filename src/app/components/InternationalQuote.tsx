import { useState, useEffect, useRef, type FormEvent } from "react";
import copy from "../content/quote-locales.json";
import guides from "../content/international.json";
import { MODELS, PRICES } from "../content/catalog";
import { ADDONS } from "../content/addons";
import { sendConfigureRequest } from "../utils/send-email";
import { isPreview } from "../utils/enquiry-verification";
import { track } from "../utils/analytics";
import { useSeo } from "../utils/seo";
export type QuoteLocale = keyof typeof copy;
export function quoteLocale():QuoteLocale {const l=new URLSearchParams(location.search).get("lang");return l && Object.prototype.hasOwnProperty.call(copy,l)?l as QuoteLocale:"en";}
const empty={name:"",email:"",phone:"",location:"",message:""};
const field="w-full rounded-lg border border-[#b8bbb4] bg-white px-3 py-3 text-base outline-offset-2 focus:outline-[#202321]";
export function InternationalQuote(){
 const l=quoteLocale(), c=copy[l], g=guides[l], models=MODELS.filter(m=>m.enabled&&PRICES[m.id]?.approved);
 const params=new URLSearchParams(location.search);
 const [model,setModel]=useState(models.find(m=>m.slug===params.get("model"))?.slug||"bunky");
 const [extras,setExtras]=useState<string[]>([]), [values,setValues]=useState(empty), [ack,setAck]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState<"idle"|"success"|"failure"|"invalid">("idle");
 const running=useRef(false);
 const chosen=models.find(m=>m.slug===model)||models[0];
 const base=Number(PRICES[chosen.id].amount.replace(/[^\d]/g,""));
 const extra=ADDONS.filter(a=>extras.includes(a.id)).reduce((sum,a)=>sum+a.price,0);
 const money=(n:number)=>new Intl.NumberFormat(l,{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(n);
 useEffect(()=>{document.documentElement.lang=l;track("contact_form_start",{model:chosen.slug});},[l]);
 useSeo({title:c.title+" | TinyPods",description:g.contactText,path:"/quote",noindex:true});
 const update=(k:keyof typeof empty,v:string)=>{setValues(p=>({...p,[k]:v}));setStatus("idle");};
 const toggle=(id:string)=>{setExtras(p=>p.includes(id)?p.filter(v=>v!==id):[...p,id]);setStatus("idle");};
 const submit=async(e:FormEvent<HTMLFormElement>)=>{
 e.preventDefault();if(running.current||status==="success"||!ack)return;
 if(values.phone.replace(/\D/g,"").length<6||!values.name.trim()||!values.location.trim()){setStatus("invalid");return;}
 running.current=true;setBusy(true);setStatus("idle");
 try{const r=await sendConfigureRequest({language:l,modelName:chosen.nameEn,configuration:"Turnkey",addons:extras, name:values.name.trim(),email:values.email.trim(),phone:values.phone.trim(),location:values.location.trim(),message:values.message.trim()});if(r.success){setStatus("success");setValues(empty);setAck(false);}else setStatus("failure");}catch{setStatus("failure");}finally{running.current=false;setBusy(false);}
 };
 const langs=Object.keys(copy) as QuoteLocale[];
 return <div className="min-h-screen bg-[#f5f4ef] text-[#202321]" lang={l}>
 <header className="bg-[#202321] text-white"><div className="max-w-6xl mx-auto px-5 py-5 flex flex-wrap items-center justify-between gap-4"><a className="font-bold text-xl" href={"/international/"+l+"/"}>TinyPods</a><nav className="flex flex-wrap gap-3 text-sm" aria-label="Languages">{langs.map(k=><a key={k} href={"/quote?lang="+k+"&model="+chosen.slug} lang={k} aria-current={k===l?"page":undefined} className={k===l?"underline font-bold":""}>{guides[k].name}</a>)}</nav></div></header>
 <main className="max-w-6xl mx-auto px-5 py-9 md:py-14">
 <a href={"/international/"+l+"/"} className="underline text-sm">{c.home}</a>
 <h1 className="text-4xl md:text-5xl font-semibold mt-5 mb-4">{c.title}</h1><p className="max-w-2xl mb-6">{c.note}</p>
 {isPreview()&&<p role="status" className="mb-5 rounded-lg bg-[#e6e9df] border border-[#87917d] p-3 text-sm">{c.test}</p>}
 <form onSubmit={submit} className="grid gap-7 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
 <fieldset disabled={busy||status==="success"} className="min-w-0 space-y-6"><legend className="text-xl font-semibold mb-3">{c.model}</legend>
 <div className="grid gap-3">{models.map(m=><label key={m.id} className={"flex items-center gap-3 p-3 rounded-xl border cursor-pointer "+(chosen.id===m.id?"border-[#202321] bg-white":"border-[#d4d7ce]")}><input type="radio" name="model" value={m.slug} checked={chosen.id===m.id} onChange={()=>{setModel(m.slug);setStatus("idle");}} className="shrink-0"/><img src={m.cardImageUrl} alt="" className="w-24 h-20 rounded-lg object-cover shrink-0" width="96" height="80"/><span className="min-w-0"><span className="block font-semibold">{m.nameEn}</span><span className="block text-sm">{money(Number(PRICES[m.id].amount.replace(/[^\d]/g,"")))}</span><span className="block text-xs">{m.dimensions.replace(/\d+(?:\.\d+)?/g,n=>new Intl.NumberFormat(l,{maximumFractionDigits:2}).format(Number(n)))}</span></span></label>)}</div>
 <div><h2 className="text-xl font-semibold mb-2">{c.extras}</h2><p className="text-sm mb-3">{c.extrasNote}</p><div className="space-y-2">{ADDONS.map((a,i)=><label key={a.id} className="flex items-center justify-between gap-3 p-3 border rounded-lg bg-white"><span className="flex items-center gap-2"><input type="checkbox" checked={extras.includes(a.id)} onChange={()=>toggle(a.id)}/>{c.extraNames[i]}</span><span className="shrink-0 font-medium">+{money(a.price)}</span></label>)}</div></div>
 <div className="p-5 rounded-xl bg-[#202321] text-white space-y-2"><div className="flex justify-between gap-3 text-sm"><span>{c.pricing}</span><span>{money(base)}</span></div><div className="flex justify-between gap-3 text-sm"><span>{c.selected}</span><span>{money(extra)}</span></div><div className="border-t border-white/30 pt-3 flex justify-between gap-3 font-semibold"><span>{c.estimate}</span><span>{money(base+extra)}</span></div></div>
 </fieldset>
 <fieldset disabled={busy||status==="success"} className="min-w-0 rounded-2xl bg-white border border-[#d4d7ce] p-5 md:p-7 space-y-4"><legend className="sr-only">{g.contact}</legend><h2 className="text-xl font-semibold">{g.contact}</h2>
 {(["name","email","phone","location"] as const).map(k=><label key={k} className="block text-sm font-medium">{c[k]}<input className={field+" mt-1"} type={k==="email"?"email":k==="phone"?"tel":"text"} autoComplete={k==="name"?"name":k==="email"?"email":k==="phone"?"tel":"address-level2"} value={values[k]} required maxLength={k==="name"?120:k==="email"?254:k==="phone"?40:200} onChange={e=>update(k,e.target.value)}/></label>)}
 <label className="block text-sm font-medium">{c.message}<textarea rows={4} maxLength={3000} className={field+" mt-1"} value={values.message} onChange={e=>update("message",e.target.value)}/></label>
 <div className="flex gap-2 items-start text-sm"><input id="quote-privacy" type="checkbox" required checked={ack} onChange={e=>setAck(e.target.checked)} className="mt-1 shrink-0"/><div><label htmlFor="quote-privacy">{c.privacy}</label><br/><a href={"/privacy?lang="+(l==="ro"?"ro":"en")} target="_blank" rel="noopener noreferrer" className="underline">{c.privacyLink}</a></div></div>
 <button type="submit" className="bg-[#202321] text-white rounded-lg p-4 w-full font-semibold disabled:opacity-60">{busy?c.sending:c.submit}</button>
 {status==="failure"||status==="invalid"?<p role="alert" className="text-red-700">{status==="failure"?c.failure:c.invalid}</p>:null}
 {status==="success"&&<p role="status" className="rounded-lg bg-green-50 p-3 text-green-900">{c.success} {isPreview()?c.test:""}</p>}
 </fieldset>
 </form></main></div>
}
