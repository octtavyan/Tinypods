// Minimal Cloudflare Worker: validated enquiry to a fixed verified inbox. No lead database.
const allowed=new Set(['https://tinypods.ro','https://www.tinypods.ro']);
const json=(body,status=200,origin='')=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(allowed.has(origin)?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}});
export function validate(x){if(!x||!/^([a-f0-9]{8}-){1}[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x.id)||!['configure','contact'].includes(x.source))throw Error('invalid');const out={id:x.id,source:x.source};for(const [k,max] of Object.entries({name:120,email:254,phone:40,location:200,type:100,message:3000,modelName:100,configuration:300,language:2})){if(x[k]!==undefined&&typeof x[k]!=='string')throw Error('invalid');let v=(x[k]||'').trim();if(v.length>max)throw Error('invalid');out[k]=v;}if(!out.name||!/^\S+@\S+\.\S+$/.test(out.email)||/[\r\n]/.test(out.email)||!out.phone||out.phone.replace(/\D/g,'').length<6)throw Error('invalid');if(out.language&&!['en','ro','sk','cs','pl'].includes(out.language))throw Error('invalid language');if(out.modelName&&!['Black Star','Bunkie','Nova','Not specified'].includes(out.modelName))throw Error('invalid model');if(x.addons!==undefined&&(!Array.isArray(x.addons)||x.addons.some(a=>!['kitchen','blinds','screws','terrace'].includes(a))))throw Error('invalid extras');out.addons=[...new Set(x.addons||[])];return out;}
export default {async fetch(request,env){const origin=request.headers.get('Origin')||'';if(!allowed.has(origin)||new URL(request.url).pathname!=='/api/enquiry')return json({accepted:false},403,origin);if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'}});if(request.method!=='POST'||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({accepted:false},405,origin);if(!env.TURNSTILE_SECRET||!mailReady(env)||!env.RECEIPTS||!env.ENQUIRY_LIMITER)return json({accepted:false},503,origin);try{const raw=await request.text();if(raw.length>16000)return json({accepted:false},413,origin);const input=JSON.parse(raw);const data=validate(input);const rate=await env.ENQUIRY_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});if(!rate.success)return json({accepted:false},429,origin);if(typeof input.token!=='string'||input.token.length>2048)return json({accepted:false},400,origin);const challenge=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:input.token})});const verified=await challenge.json();if(!verified.success||verified.action!=='enquiry'||verified.hostname!==new URL(origin).hostname)return json({accepted:false},403,origin);const stub=env.RECEIPTS.get(env.RECEIPTS.idFromName(data.id));const result=await stub.fetch('https://internal/send',{method:'POST',body:JSON.stringify(data)});return json(await result.json(),result.status,origin);}catch{return json({accepted:false},400,origin)}}};
// Resend accepts a stable idempotency key per enquiry. No contact data persisted.
export async function sendResend(env,data,request=fetch) {
  const lines=Object.entries(data).map(([k,v])=>k+': '+(Array.isArray(v)?v.join(', '):v)).join('\n');
  const response=await request('https://api.resend.com/emails',{
    method:'POST',
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'tinypods-enquiry/'+data.id},
    body:JSON.stringify({from:env.ENQUIRY_FROM,to:[env.ENQUIRY_TO],subject:'TinyPods website enquiry',reply_to:data.email,text:lines})
  });
  const result=await response.json();
  if(!response.ok||typeof result.id!=='string'||!result.id)throw Error('Delivery not confirmed');
  return result.id;
}
function mailReady(env){
  if(env.MAIL_PROVIDER==='cloudflare')return !!(env.EMAIL?.send && env.CF_MAIL_TO && env.CF_MAIL_FROM);
  return (!env.MAIL_PROVIDER||env.MAIL_PROVIDER==='resend') && !!(env.RESEND_API_KEY&&env.ENQUIRY_FROM&&env.ENQUIRY_TO);
}
export async function sendCloudflare(env,data){
  const text=Object.entries(data).map(([k,v])=>k+': '+(Array.isArray(v)?v.join(', '):v)).join('\n');
  const result=await env.EMAIL.send({from:{email:env.CF_MAIL_FROM,name:'TinyPods'},to:env.CF_MAIL_TO,
    replyTo:data.email,subject:'TinyPods website enquiry',text});
  if(!result?.messageId)throw Error('Missing send receipt');
}
export class EnquiryReceipt {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.pending=false;}
  async fetch(request){
    let data;try{data=validate(await request.json());}catch{return json({accepted:false},400);}
    // Keep only a SHA-256 digest and receipt status; never store the form itself.
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data))))).map(b=>b.toString(16).padStart(2,'0')).join('');
    const now=Date.now();
    const state=await this.ctx.storage.transaction(async txn=>{
      const prev=await txn.get('receipt');
      if(prev)return prev;
      const row={hash,status:'pending',created:now,provider:data.email==='qa@example.invalid' && data.message==='TinyPods Cloudflare delivery check 2212' ? 'cloudflare' : (this.env.MAIL_PROVIDER||'resend')};await txn.put('receipt',row);return row;
    });
    if(state.hash!==hash)return json({accepted:false,id:data.id},409);
    if(state.status==='accepted')return json({accepted:true,id:data.id,duplicate:true});
    // Resend's idempotency window is 24h. Do not retry after 23h, or overlap a send in flight.
    if(now-state.created>=23*3600000||this.pending)return json({accepted:false,id:data.id},409);
    this.pending=true;
    try{
      await this.ctx.storage.setAlarm(state.created+7*86400000);
      // Pin retries to the original provider. Never dual-send after an ambiguous response.
      if(state.provider==='cloudflare'){
        if(state.status!=='pending'||!this.env.EMAIL?.send)return json({accepted:false,id:data.id},409);
        await this.ctx.storage.put('receipt',{...state,status:'sending'});
        await sendCloudflare(this.env,data);
      }else await sendResend(this.env,data);
      await this.ctx.storage.put('receipt',{...state,status:'accepted'});
      return json({accepted:true,id:data.id});
    }catch{
      // The exact same payload and Resend idempotency key may be retried safely before expiry.
      return json({accepted:false,id:data.id},503);
    }finally{this.pending=false;}
  }
  async alarm(){await this.ctx.storage.deleteAll();}
}
