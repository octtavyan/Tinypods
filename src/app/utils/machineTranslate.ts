import { RO_DICT } from '../content/copy.ro';
export function staticRo(text:string):string|undefined{return RO_DICT[text];}
export function needsTranslation(_s:string){return false;}
export async function translateMany(strings:string[]){return strings.map(s=>staticRo(s)??null);}
