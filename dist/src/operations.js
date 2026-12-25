/** Fælles missionsmotor – anvendes af både kampagne og enkeltstående scenarier.
 * Historie, dispatch, ankomst og debrief er data; figurer og turn engine er uændrede.
 * Alle afstande, sikkerhedsregler og figurer er abstrakte, fiktive spilmekanikker.
 */
import { BANK_DEMANDS, suspectLine } from './scenarios/bank-hostages/dialogue.js';
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function openingFor(mission){
 if(mission.hostageScene){
  const order=suspectLine('order');
  const demand=suspectLine(BANK_DEMANDS[0].opening);
  return [
  {phase:'bank-dispatch',title:'DISPATCH · 211 · CODE PURPLE',text:'All units in the vicinity, a 211 in progress. Be advised. We need all vehicles to Ashport Central Bank for a 211 and Code Purple.',duration:14},
  {phase:'bank-normal',title:'Ashport Central Bank',text:'Customers and bank staff are going about their day.',duration:2.5},
  {phase:'bank-robbery',title:'Robbery in progress',text:'Masked robbers enter the fictional bank. The normal scene is interrupted.',duration:4.5},
  {phase:'bank-incident',title:'Shots fired',text:'The bank guard is injured and falls to the floor.',duration:2},
  {phase:'bank-hostages',title:'Everyone on the floor!',text:order.text,voice:order,duration:4},
  {phase:'bank-demand',title:'BANK CONTACT · FIRST DEMANDS',text:demand.text,voice:demand,duration:5},
  {phase:'bank-confirmed',title:'COMMAND · 15 confirmed',text:'Fifteen hostages confirmed. Civilian protection is the primary objective.',duration:4},
  {phase:'arrival',title:'SWAT unit on scene',text:'Command, SWAT on scene. Awaiting deployment.',duration:6.5},
  {phase:'ready',title:'Briefing · protect all fifteen hostages',text:'All fifteen hostages must be evacuated. Resolve the incident. Continue when ready.',duration:2.5}
 ];
 }
 return [
  {phase:'briefing',title:mission.hostageScene?'Hostage crisis · live report':'SWAT mission briefing',text:(mission.story||mission.brief)+' '+mission.lead,duration:mission.hostageScene?10:7},
  {phase:'arrival',title:'SWAT unit on scene',text:mission.district+' · Your team is deploying from its transport.',duration:6.5},
  {phase:'ready',title:'Command ready',text:mission.lead,duration:2.5}
 ];
}
/** Startkontakter fordeles på kendte, gangbare felter uden at stå ved holdet. */
export function oppositionPositions(layout,units,count,walkable){
 const used=new Set(layout.civilianCells.map(p=>p.x+','+p.y)),out=[];
 const eligible=p=>!used.has(p.x+','+p.y)&&walkable(p.x,p.y,layout)&&units.every(u=>distance(u,{x:p.x+.5,y:p.y+.5})>=8);
 const add=p=>{if(eligible(p)&&out.length<count){out.push(p);used.add(p.x+','+p.y)}};
 layout.enemyCells.forEach(add);
 for(let y=0;y<layout.size;y++)for(let x=0;x<layout.size;x++)if(!layout.incident||insideIncident(layout,{x,y}))add({x,y});
 return out;
}
export function insideIncident(layout,p){const a=layout.incident;return !a||p.x>=a.x&&p.x<a.x+a.w&&p.y>=a.y&&p.y<a.y+a.d}
/** Civile behandles som beskyttede spilobjekter. En beskyttet kontakt kan forhandles med. */
export function protectedContact(sim,e){
 return sim.mission.goal==='hostage'&&e.state==='hostile'&&sim.civilians.some(c=>c.state==='hostage'&&c.guardId===e.id);
}
/** Spillet tilbageholder engagement ved beskyttet kontakt eller en civil i den abstrakte linje. */
export function unsafeShot(sim,e,u){
 if(protectedContact(sim,e))return true;
 const dx=e.x-u.x,dy=e.y-u.y,d2=dx*dx+dy*dy;
 return d2>0&&sim.civilians.some(c=>{if(!['hostage','evacuating'].includes(c.state))return false;
 const t=((c.x-u.x)*dx+(c.y-u.y)*dy)/d2;return t>0&&t<1&&distance(c,{x:u.x+t*dx,y:u.y+t*dy})<.6});
}
export function damageSummary(sim){
 const damage=Math.round(sim.units.reduce((n,u)=>n+Math.max(u.damageTaken||0,u.maxHp-u.hp),0));
 return {damage,quality:Math.max(0,Math.round(100-damage*.22-sim.stats.neutralized*5-(sim.units.length-sim.stats.officers)*15-(sim.civilians.length-sim.stats.safe)*10))};
}


/** Sample at uniform speed along a short authored animation path. Purely visual. */
export function sampleArrival(route,progress){
 const lengths=route.slice(1).map((b,i)=>distance(route[i],b));
 const total=lengths.reduce((a,b)=>a+b,0);let remaining=Math.max(0,Math.min(1,progress))*total;
 for(let i=0;i<lengths.length;i++){
  const a=route[i],b=route[i+1],len=lengths[i];
  if(remaining<=len||i===lengths.length-1){const f=len?Math.min(1,remaining/len):1;return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,facing:Math.atan2(b.y-a.y,b.x-a.x)};}
  remaining-=len;
 }
 return {...route[0],facing:0};
}
