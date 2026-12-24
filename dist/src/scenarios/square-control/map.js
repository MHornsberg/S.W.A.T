/** Selvstændigt scenariekort baseret på depotets lokation. Ændr kun dette kort her. */
import {createMap as baseMap} from "../depot-warrant/map.js";
export function createMap(){
  const map=baseMap();
  map.name='Meridian Freight Yard';
  return map;
}
