/**
 * DØRE – kortdata, dørtilstand og rumstatus.
 * En dør er en gangbar rute (figurer kan åbne den), men en lukket
 * dør blokerer faktisk syn. Ingen handling foregår under planlægning.
 * De fiktive kortfelter og handlinger er alene spilregler.
 */
const indices=new WeakMap();
export const DOOR_ACTION_SECONDS=.32;
/** Gør det nemt at definere en enkelt eller dobbelt dør i map.js. */
export function door(id,name,x,y,axis='x',width=1,style='wood',initialOpen=false){
 return {id,name,axis,style,initialOpen,cells:Array.from({length:width},(_,i)=>({x:x+(axis==='x'?i:0),y:y+(axis==='y'?i:0)}))};
}
/** Bygger en separat dørinstans i hukommelsen for hver mission. */
export function initializeDoors(layout){
 layout.doors=(layout.doors||[]).map(d=>({...d,cells:d.cells.map(p=>({...p})),open:!!d.initialOpen,changedAt:-10}));
 indices.delete(layout);
 return layout;
}
/** Find dør i O(1), også når synslinjer testes mange gange. */
export function doorAt(layout,x,y){
 if(!layout.doors?.length||x<0||y<0||x>=layout.size||y>=layout.size)return null;
 let map=indices.get(layout);
 if(!map){map=new Map();for(const d of layout.doors)for(const p of d.cells)map.set(p.y*layout.size+p.x,d);indices.set(layout,map)}
 return map.get(y*layout.size+x)||null;
}
export function doorById(layout,id){return (layout.doors||[]).find(d=>d.id===id)||null}
/** Døre har to tilstødende sider; figuren skal stå ved en af disse. */
export function doorAdjacentCells(d){
 return d.cells.flatMap(p=>d.axis==='x'?[{x:p.x,y:p.y-1},{x:p.x,y:p.y+1}]:[{x:p.x-1,y:p.y},{x:p.x+1,y:p.y}]);
}
export function atDoor(actor,d){
 const x=Math.floor(actor.x),y=Math.floor(actor.y);
 return doorAdjacentCells(d).some(p=>p.x===x&&p.y===y);
}
export function containsActor(d,actor){return d.cells.some(p=>Math.floor(actor.x)===p.x&&Math.floor(actor.y)===p.y)}
export function doorCenter(d){
 return {x:d.cells.reduce((n,p)=>n+p.x+.5,0)/d.cells.length,y:d.cells.reduce((n,p)=>n+p.y+.5,0)/d.cells.length};
}
/** Find det mest specifikke rum ved en figur (lille kontor før stor hal). */
export function roomAt(layout,position){
 return (layout.rooms||[]).filter(r=>position.x>=r.x&&position.x<r.x+r.w&&position.y>=r.y&&position.y<r.y+r.d).sort((a,b)=>a.w*a.d-b.w*b.d)[0]||null;
}
/** Kendt plantegning er ikke det samme som undersøgt rum. */
export function roomStatus(sim,room,isWalkable){
 let total=0,seen=0,visible=0;
 for(let y=room.y;y<room.y+room.d;y++)for(let x=room.x;x<room.x+room.w;x++){
  if(!isWalkable(x,y,sim.layout)||roomAt(sim.layout,{x:x+.5,y:y+.5})!==room)continue;
  total++;
  if(sim.fog.visited?.has(y*sim.layout.size+x))seen++;
  if(sim.fog.state(x,y)===2)visible++;
 }
 return {total,seen,visible,percent:total?Math.round(seen/total*100):0,status:visible?'In view':seen?'Visited':'Not checked'};
}
