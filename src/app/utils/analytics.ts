import {eligible,captureCampaign} from './adJourney';

let lastPath = '';
let viewed = '';
function emit(...args: unknown[]) {
  try { if (eligible()) (window as any).fbq?.(...args); } catch {}
}
export function track(event:string, params:Record<string,string|number|boolean>={}) {
  emit('trackCustom',event,params);
}
export function page() {
  if (!eligible()) { lastPath=''; viewed=''; return; }
  if (lastPath===location.pathname) return;
  lastPath=location.pathname;
  viewed='';
  captureCampaign();
  emit('track','PageView');
}
export function modelView(model:string) {
  if (!eligible() || location.pathname !== '/model/'+model || viewed===model) return;
  if (typeof (window as any).fbq !== 'function') return;
  page();
  viewed=model;
  track('model_view',{model});
  emit('track','ViewContent',{content_ids:[model],content_type:'product'});
}
// Keep off until Meta automatic rules and server event deduplication are verified.
const leadEnabled = false;
export function confirmedLead(id:string,model:string) {
  if (leadEnabled) emit('track','Lead',{model},{eventID:id});
}
