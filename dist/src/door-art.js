/** DØRGRAFIK – originalt Phaser-tegnelag. Gemmer ingen gameplay-tilstand. */
import {doorCenter,DOOR_ACTION_SECONDS} from './doors.js';
const clamp=v=>Math.max(0,Math.min(1,v));
/** Projektér et panel med ramme, hængsel, glas/metal og håndtag. */
function panel(g,w,a,b,z0,z1,color,alpha=1){
 const points=[w.project(a.x,a.y,z0),w.project(b.x,b.y,z0),w.project(b.x,b.y,z1),w.project(a.x,a.y,z1)];
 g.fillStyle(color,alpha).fillPoints(points,true).lineStyle(1,0x26363a,.86).strokePoints(points,true);
}
function line(g,w,a,b,z,color,width=2){const p=w.project(a.x,a.y,z),q=w.project(b.x,b.y,z);g.lineStyle(width,color,.95).lineBetween(p.x,p.y,q.x,q.y)}
/** Åbning/lukning følger simulationsuret; skjult tilstand læses kun fra fog-hukommelsen. */
export function drawDoors(scene){
 const g=scene.doorGraphic,w=scene.world,sim=scene.sim;g.clear();
 for(const d of sim.layout.doors||[]){
  const intro=scene.openingActive&&scene.sim.opening[scene.openingIndex]?.phase==='briefing';
  const known=d.cells.some(p=>sim.fog.state(p.x,p.y)>0);
  if(!intro&&!known)continue;
  const visible=intro||!sim.fogEnabled||d.cells.some(p=>sim.fog.state(p.x,p.y)===2);
  const state=visible?d.open:sim.fog.doors.get(d.id)??d.initialOpen;
  let progress=state?1:0;
  if(visible&&scene.controller.settings.motion&&!intro){const f=clamp((sim.time-d.changedAt)/DOOR_ACTION_SECONDS);progress=state?f:1-f;}
  const dx=d.axis==='x'?1:0,dy=d.axis==='y'?1:0,len=d.cells.length;
  const a={x:d.cells[0].x+(dy?.5:0),y:d.cells[0].y+(dx?.5:0)};
  const b={x:a.x+dx*len,y:a.y+dy*len};const h=d.style==='steel'?2.44:2.30;
  const axis=(t)=>({x:a.x+dx*t,y:a.y+dy*t});
  // Fixed threshold and frame: meaningful even when the panels are open.
  line(g,w,a,b,.035,0x686b66,5);line(g,w,a,b,.055,0xc3bca9,1.2);
  for(const end of [a,b]){const p=w.project(end.x,end.y),q=w.project(end.x,end.y,h+.12);g.lineStyle(4,0x36464a,1).lineBetween(p.x,p.y,q.x,q.y);g.lineStyle(1.3,0xb4bfba,1).lineBetween(p.x-1,p.y,q.x-1,q.y)}
  line(g,w,a,b,h+.10,0x404f50,5);line(g,w,a,b,h+.14,0xb6bcb5,1.5);
  if(d.style==='steel'){
   const bottom=progress*h;
   if(bottom<h-.025){panel(g,w,axis(.04),axis(len-.04),bottom,h,0x65727a);for(let z=bottom+.16;z<h;z+=.18)line(g,w,axis(.055),axis(len-.055),z,0xadb9b8,1)}
  }else{
   const leaves=len>1?2:1,span=len/leaves;
   for(let i=0;i<leaves;i++){
    const hinge=i===0?axis(.045):axis(len-.045),sign=i===0?1:-1,ang=progress*Math.PI*.48;
    const end={x:hinge.x+dx*sign*(span-.09)*Math.cos(ang)-dy*(span-.09)*Math.sin(ang),y:hinge.y+dy*sign*(span-.09)*Math.cos(ang)+dx*(span-.09)*Math.sin(ang)};
    panel(g,w,hinge,end,.04,h-.035,d.style==='glass'?0x506469:0x72583e,d.style==='glass'?.82:1);
    const inset=t=>({x:hinge.x+(end.x-hinge.x)*t,y:hinge.y+(end.y-hinge.y)*t});
    panel(g,w,inset(.10),inset(.90),d.style==='glass'?.27:1.08,h-.15,d.style==='glass'?0x8fafb6:0x433e31,d.style==='glass'?.36:1);
    if(d.style==='glass'){
     line(g,w,inset(.08),inset(.92),.9,0xb4bfbd,2);
     line(g,w,inset(.10),inset(.90),h-.27,0xd3dad4,1);
     panel(g,w,inset(.10),inset(.90),.07,.23,0x526266,1);
    }
    else panel(g,w,inset(.13),inset(.87),.21,.85,0x906f4c,.9);
    const hand=w.project(inset(.84).x,inset(.84).y,.94);g.fillStyle(0xdacb9a,1).fillCircle(hand.x,hand.y,2);
   }
  }
  if(!intro&&(scene.mode==='door'||sim.plans.get(scene.activeUnit?.id)?.target?.id===d.id)){
   const p=doorCenter(d),q=w.project(p.x,p.y,.02);
   const color=state?0x84e8bd:0xe9c889;g.lineStyle(2,color,.94).strokeEllipse(q.x,q.y,w.t*.95*len,w.t*.48);g.fillStyle(color,1).fillCircle(q.x,q.y,3);
  }
 }
}
/** Find den dør brugeren trykker på – også hvis der klikkes på selve dørbladet. */
export function hitDoor(scene,px,py){
 const sim=scene.sim,w=scene.world;
 return (sim.layout.doors||[]).filter(d=>d.cells.some(p=>sim.fog.state(p.x,p.y)>0)).map(d=>{
  const c=doorCenter(d),p=w.project(c.x,c.y,.70);
  return {d,score:Math.hypot((px-p.x)/Math.max(1,d.cells.length),py-p.y)};
 }).filter(({score})=>score<=30).sort((a,b)=>a.score-b.score)[0]?.d||null;
}
