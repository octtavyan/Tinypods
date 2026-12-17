import { MEDIA,mediaItems } from '../content/media';
export interface MediaItem {id:string;url:string;filename:string;type:string;}
export function getHeroFallbackUrl(){return MEDIA.hero[0]||null;}
export function getCachedHeroUrls(){return MEDIA.hero;}
export function getCachedHeroMedia(){return mediaItems(MEDIA.hero);}
export function syncHeroCache(_m:MediaItem[]){return false;}
