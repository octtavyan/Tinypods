// Read-only build-time content. No database or network calls.
import { MODELS, PRICES, INCLUSIONS } from '../content/catalog';
import { MEDIA,mediaItems } from '../content/media';
import { buildDefaultModelDetailsContent, buildDefaultModelDetailsContentRo } from './model-defaults';
export interface Section {id:string;pageId:string;sectionName:string;content:any;content_en?:any;content_ro?:any;}
export interface Page {id:string;slug:string;title:string;createdAt:string;}
const section=(pageId:string,sectionName:string,en:any,ro=en):Section=>({id:pageId+':'+sectionName,pageId,sectionName,content:en,content_en:en,content_ro:ro});
const modelSections=MODELS.map(m=>{const p=PRICES[m.id];const shared={galleryImages:mediaItems(p.gallery),turnkeyPriceVat:p.amount,vatTreatment:'included',vatRate:21,specApproved:p.approved,turnkeyPriceApproved:p.approved,technicalSpecApproved:false};return section(m.id,'Model Details',{...buildDefaultModelDetailsContent(m),...shared,turnkeyItems:p.approved?INCLUSIONS.en:[]},{...buildDefaultModelDetailsContentRo(m),...shared,turnkeyTitle:'La cheie',turnkeyItems:p.approved?INCLUSIONS.ro:[]});});
const sections=[...modelSections,section('landing-page','Hero Section',{media:mediaItems(MEDIA.hero)}),section('landing-page','Discover Section',{image:mediaItems([MEDIA.discover])})];
export function getLocalizedContent(s:Section|null,l:'en'|'ro'){return s?(l==='ro'?s.content_ro??s.content:s.content_en??s.content):null;}
export function getCachedSection(id:string,name:string){return sections.find(s=>s.pageId===id&&s.sectionName===name)||null;}
export async function getSection(id:string,name:string){return getCachedSection(id,name);}
export async function getPageSections(id:string,names:string[]){return new Map(names.flatMap(n=>{const s=getCachedSection(id,n);return s?[[n,s] as [string,Section]]:[]}));}
export async function warmupEdgeFunction(){}
