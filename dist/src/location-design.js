/** Kompatibilitetsmodul: bykortene redigeres i hver scenariemappe. */
import {createMap as market} from './scenarios/harbor-rescue/map.js';
import {createMap as depot} from './scenarios/depot-warrant/map.js';
import {createMap as archive} from './scenarios/quarter-lockdown/map.js';
export function cityLocations(){return [market(),depot(),archive()]}
