import { confirmedLead } from './analytics';
import { canonicalModel } from './adJourney';
import { enquiryToken,isPreview } from './enquiry-verification';
export interface ContactSubmission { language?:string;addons?:string[];name:string;email:string;phone?:string;location?:string;type?:string;message?:string;modelName?:string;configuration?:string; }
export interface SendEmailResult {leadId?:string;success:boolean;emailSent:boolean;dataSaved:boolean;error?:string;}
let last:{key:string,id:string,expires:number}|undefined;let pending:Promise<SendEmailResult>|undefined;
async function submit(source:'contact'|'configure',data:ContactSubmission):Promise<SendEmailResult>{if(pending)return pending;const text=JSON.stringify([source,data]); const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));const key=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');if(pending)return pending;// Preserve retry identity across refreshes in this tab, without storing contact fields.
let saved=last;
try { const raw=sessionStorage.getItem('tinypods.enquiry.retry'); if(raw) saved=JSON.parse(raw); } catch {}
const id=saved?.key===key&&saved.expires>Date.now()?saved.id:crypto.randomUUID();
last={key,id,expires:saved?.key===key&&saved.expires>Date.now()?saved.expires:Date.now()+23*3600000};
try {sessionStorage.setItem('tinypods.enquiry.retry',JSON.stringify(last));}catch{}pending=(async()=>{try{const token=await enquiryToken();const endpoint=isPreview()?'/api/enquiry':import.meta.env.VITE_ENQUIRY_ENDPOINT||'/api/enquiry';const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,source,...data,token}),credentials:'omit',cache:'no-store'});const out=await r.json();if(!r.ok||out.accepted!==true||out.id!==id)return {success:false,emailSent:false,dataSaved:false,error:'Delivery not confirmed'};if(!isPreview())confirmedLead(id,canonicalModel(data.modelName||''));return {success:true,emailSent:!isPreview(),dataSaved:false,leadId:id};}catch{return {success:false,emailSent:false,dataSaved:false,error:'Delivery not confirmed'};}finally{pending=undefined;}})();return pending;}
export function sendConfigureRequest(data:ContactSubmission){return submit('configure',data)}
export function sendContactMessage(data:ContactSubmission){return submit('contact',data)}
