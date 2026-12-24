/** Terrænregler, fælles for alle missioner. Kortdata ligger i scenariemapper. */
import {createMap as factory} from './scenarios/silent-factory/map.js';
import {createMap as dock} from './scenarios/north-dock/map.js';
import {createMap as wood} from './scenarios/pine-ridge/map.js';
export const TERRAIN_MAPS=[factory(),dock(),wood()];
/** Terræntype for et enkelt felt. Vand er den eneste ikke-gangbare grundflade. */
export function surfaceAt(layout,x,y){
  if(layout.terrain==='dock'){
    if(x>=26)return [4,5,6,7,17,18,19,20,30,31,32,33].includes(y)?'pier':'water';
    return x>=23?'quay':'concrete';
  }
  if(layout.terrain==='factory')return x>1&&x<39&&y>2&&y<37?'factory':'gravel';
  if(layout.terrain==='woodland'){
    if([4,5,6,19,20,31,32].includes(x)||[10,11,12,19,20,32,33].includes(y))return 'trail';
    return (x*7+y*13)%17<5?'mud':'grass';
  }
  return 'urban';
}
/** Multiplikator i bevægelsesrutinen; alle figurer påvirkes af underlaget. */
export function terrainSpeed(layout,x,y){
  return ({mud:.75,grass:.88,gravel:.90,pier:.96})[surfaceAt(layout,Math.floor(x),Math.floor(y))]||1;
}
