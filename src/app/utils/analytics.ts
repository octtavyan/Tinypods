import {eligible,captureCampaign} from './adJourney';
let lastPath='',viewed=''; const sent=new Set<string>();
const w=()=>window as any;
const enabled=()=>import.meta.env.VITE_ADS_ENABLED==='true'&&eligible();
function meta(...a:any[]){try{if(enabled())w().fbq?.(...a)}catch{}}
function oai(...a:any[]){try{if(enabled())w().oaiq?.(...a)}catch{}}
export function track(event:string,params:Record<string,string|number|boolean>={}){if(!['whatsapp_click','quote_cta_click','contact_form_start','contact_form_validation_error','contact_form_success'].includes(event))return;meta('trackCustom',event,params);if(event==='whatsapp_click'||event==='quote_cta_click')oai('measure','custom',{type:'custom'},{custom_event_name:event});}
export function page(){if(!enabled()){lastPath='';viewed='';return}if(lastPath===location.pathname)return;lastPath=location.pathname;viewed='';captureCampaign();meta('track','PageView');oai('measure','page_viewed',{type:'contents',contents:[{id:lastPath,content_type:'page'}]});}
export function modelView(model:string){if(!enabled()||location.pathname!=='/model/'+model||viewed===model)return;page();viewed=model;meta('track','ViewContent',{content_ids:[model],content_type:'product'});oai('measure','contents_viewed',{type:'contents',contents:[{id:model,content_type:'product'}]});}
export function confirmedLead(id:string,model:string){if(!enabled()||sent.has(id))return;sent.add(id);meta('track','Lead',{model},{eventID:id});oai('measure','lead_created',{type:'customer_action'},{event_id:id});}
