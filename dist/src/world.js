/** KORT OG GRAFIK: kortdata, gangbarhed, ruteberegning og isometrisk Phaser-tegning. */
// Orthographic projection and original varied layouts.
import {TERRAIN_MAPS,surfaceAt} from "./terrains.js";
import {makeBank} from './interiors.js';
import {cityLocations} from './location-design.js';
import {doorAt,initializeDoors} from './doors.js';
import {EnvironmentPainter} from "./environment-art.js";
let worldTextureSerial=0;
/** Størrelse på et oprindeligt bydistrikt. */
export const CORE_SIZE=13;
/** Hele bykortets bredde og højde i spillefelter. */
export const SIZE=41;
/** Grunddata for bygninger. */
export const BUILDINGS=[
 {x:0,y:0,w:4,d:3,h:2.5,color:0x51616a,name:'OFFICES'},
 {x:6,y:0,w:3,d:3,h:3.5,color:0x465b68,name:'WAREHOUSE'},
 {x:10,y:0,w:3,d:4,h:2.2,color:0x777e70,name:'MARKET'},
 {x:0,y:6,w:3,d:3,h:1.75,color:0x64777a,name:'CLINIC'},
 {x:0,y:10,w:4,d:3,h:2.8,color:0x555f6a,name:'STATION'},
 {x:10,y:7,w:3,d:3,h:2.5,color:0x606a6e,name:'DEPOT'},
 {x:10,y:11,w:3,d:2,h:1.65,color:0x736c60,name:'GARAGE'}
];
/** Grundkort til den animerede intro (ikke et spilbart scenarie). */
export const MENU_LAYOUT={size:CORE_SIZE,terrain:'urban',buildings:BUILDINGS,extract:{x:4,y:12},spawn:{x:4,y:11},coverCells:[]};
export const MAPS=[...cityLocations(),...TERRAIN_MAPS,makeBank()];
/** Oversæt koordinater til kortets sektornavn. */
export const sectorFor=(x,y)=>String.fromCharCode(65+Math.min(2,Math.max(0,Math.floor(x/13))))+(1+Math.min(2,Math.max(0,Math.floor(y/13))));
// Naturlig dækning: alle markører er gangbare nabofelter til synlige objekter.
export function naturalCover(layout){
 const n=layout.size||SIZE,occupied=(x,y)=>layout.buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.d);
 const result=[];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(occupied(x,y)||surfaceAt(layout,x,y)==='water'||[layout.spawn,layout.extract,...(layout.formation||[])].some(p=>p.x===x&&p.y===y))continue;
  const sources=layout.buildings.filter(b=>(x>=b.x-1&&x<=b.x+b.w&&y>=b.y&&y<b.y+b.d)||(y>=b.y-1&&y<=b.y+b.d&&x>=b.x&&x<b.x+b.w));
  if(sources.length)result.push({x,y,sources});
 }
 return result;
}
function prepareLayout(m){
 // The response vehicle is associated with a real blocked footprint, never a fake cover tile.
 const candidates=[{x:m.spawn.x-2,y:m.spawn.y+1},{x:m.spawn.x-2,y:m.spawn.y-1},{x:m.spawn.x+2,y:m.spawn.y-2},{x:m.spawn.x+3,y:m.spawn.y+1}];
 const existing=m.buildings.find(b=>b.name==='Response vehicle');
 if(existing){existing.kind='response-truck';m.response=existing;}
 else{
  // Preserve all authored objective and contact cells.
  const reserved=[m.spawn,m.extract,...m.enemyCells,...m.civilianCells,...(m.formation||[])];
  const p=candidates.find(p=>p.x>=0&&p.y>=0&&p.x<m.size&&p.y<m.size&&surfaceAt(m,p.x,p.y)!=='water'&&!reserved.some(c=>c.x===p.x&&c.y===p.y)&&!m.buildings.some(b=>p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.d));
  if(p){m.response={...p,w:1,d:1,h:.8,kind:'response-truck',name:'Response vehicle',color:0x34434a};m.buildings.push(m.response);}
 }
 initializeDoors(m);
 m.coverCells=naturalCover(m);
 return m;
}
MAPS.forEach(prepareLayout);
/** Skab en helt ny kortinstans til den valgte mission, uden delt tilstand. */
export function layoutForMission(mission){return prepareLayout(mission.createMap?mission.createMap():structuredClone(MAPS[mission.mapIndex]));}
/** Faste objektivpositioner. */
export const OBJECTIVE_POSITIONS=[{x:5,y:2},{x:7,y:6},{x:9,y:11}];
const occupancyCache=new WeakMap();
const sightCache=new WeakMap();
/** Byg og cache kortets grid over blokerede felter. */
function occupancy(layout){
  let grid=occupancyCache.get(layout);if(grid)return grid;
  const n=layout.size||SIZE;grid=new Uint8Array(n*n);
  for(const b of layout.buildings)for(let y=b.y;y<b.y+b.d;y++)for(let x=b.x;x<b.x+b.w;x++)grid[y*n+x]=1;
  sightCache.set(layout,grid.slice());
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(surfaceAt(layout,x,y)==='water')grid[y*n+x]=1;
  occupancyCache.set(layout,grid);return grid;
}
/** Undersøg om et felt er inden for kortet og kan betrædes. */
export function isWalkable(x,y,layout=MAPS[0]){
  const n=layout.size||SIZE;return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<n&&y<n&&!occupancy(layout)[y*n+x];
}
/** Vand blokerer bevægelse, men ikke syn. Fysiske vægge og træer blokerer begge. */
export function blocksSight(x,y,layout=MAPS[0]){
  const n=layout.size||SIZE;
  if(x<0||y<0||x>=n||y>=n)return true;
  occupancy(layout);
  return !!sightCache.get(layout)[y*n+x]||doorAt(layout,x,y)?.open===false;
}
// Indexed BFS is inexpensive on a 41×41 grid and keeps identical four-way
// path semantics. The typed arrays avoid thousands of per-path string keys.
/** Find en rute på gridet mellem start og mål. */
export function findPath(start,end,layout=MAPS[0]){
  const n=layout.size||SIZE;
  if(!isWalkable(end.x,end.y,layout)||!isWalkable(start.x,start.y,layout))return [];
  const first=start.y*n+start.x,last=end.y*n+end.x;if(first===last)return [];
  const prev=new Int32Array(n*n).fill(-2),q=new Int32Array(n*n),blocked=occupancy(layout);
  let length=1;q[0]=first;prev[first]=-1;
  for(let head=0;head<length;head++){
    const k=q[head];if(k===last){const result=[];for(let i=k;i!==first;i=prev[i])result.push({x:i%n,y:Math.floor(i/n)});return result.reverse()}
    const x=k%n,y=Math.floor(k/n);
    for(const next of [x+1<n?k+1:-1,x>0?k-1:-1,y+1<n?k+n:-1,y>0?k-n:-1]){
      if(next<0||blocked[next]||prev[next]!==-2)continue;prev[next]=k;q[length++]=next;
    }
  }return [];
}
/** Tegn en udfyldt polygon i Phaser. */
function poly(g,pts,color,alpha=1,stroke=null){g.fillStyle(color,alpha);g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)g.lineTo(pts[i].x,pts[i].y);g.closePath();g.fillPath();if(stroke!==null){g.lineStyle(1,stroke,.55);g.strokePath()}}
/** Beregn en lysere eller mørkere variant af en farve. */
function shade(color,f){return Phaser.Display.Color.GetColor(Math.min(255,((color>>16)&255)*f),Math.min(255,((color>>8)&255)*f),Math.min(255,(color&255)*f))}
/** Grafikklasse: gør koordinater fra modellen til et isometrisk bykort. */
export class IsometricWorld {
  /** Opret skala, grafikobjekter og layout for scenen. */
  constructor(scene,mode,layout=MENU_LAYOUT){this.scene=scene;this.mode=mode;this.layout=layout;this.size=layout.size||SIZE;this.g=scene.add.graphics().setDepth(-100);this.fx=scene.add.graphics().setDepth(2000);this.labels=[];this.textureKey="tc-world-baked-"+(++worldTextureSerial);this.baked=null;this.bakeSignature=null;this.resize()}
  /** Tilpas verdens projektion til lærredets størrelse. */
  resize(){const {width:w,height:h}=this.scene.scale;if(this.mode==='mission'){this.t=36;this.ox=this.size*this.t+180;this.oy=360}else{this.t=Math.min(w/24,h/15);this.ox=w*.66;this.oy=h*.5-this.size*this.t*.48}this.draw()}
  /** Konvertér verdens x/y/z til pixelkoordinater. */
  project(x,y,z=0){return {x:this.ox+(x-y)*this.t,y:this.oy+(x+y)*this.t*.48-z*this.t*.56}}
  /** Konvertér et musepunkt tilbage til et kortfelt. */
  unproject(px,py){const x=(px-this.ox)/this.t,y=(py-this.oy)/(this.t*.48);return {x:Math.floor((x+y)/2),y:Math.floor((y-x)/2)}}
  /** Lav fire projicerede hjørner af et kortområde. */
  quad(x,y,w,d,z=0){return [this.project(x,y,z),this.project(x+w,y,z),this.project(x+w,y+d,z),this.project(x,y+d,z)]}
  /** Tegn en flade i verden. */
  ground(x,y,w,d,color,alpha=1,z=0){poly(this.g,this.quad(x,y,w,d,z),color,alpha)}
  /** Tegn en linje på canvas. */
  line(a,b,color,alpha=1,width=1){this.g.lineStyle(width,color,alpha);this.g.lineBetween(a.x,a.y,b.x,b.y)}
  /** Tegn en tredimensional blok med skygge. */
  block(x,y,w,d,h,color){const q=this.quad(x,y,w,d),t=this.quad(x,y,w,d,h);poly(this.g,[q[1],q[2],t[2],t[1]],shade(color,.62),1,0x26373e);poly(this.g,[q[2],q[3],t[3],t[2]],shade(color,.47),1,0x26373e);poly(this.g,t,shade(color,1.15),1,0x839295)}
  /** Tegn en hel bygning. */
  building(b){
    const {x,y,w,d,h,color}=b;
    this.ground(x+.22,y+.18,w,d,0x050d12,.42);
    this.block(x,y,w,d,h,color);
    // Floors and illuminated windows on two facades (not just flat roof tiles).
    for(let i=.36;i<w-.18;i+=.57)for(let z=.38;z<h-.18;z+=.62){
      const on=(Math.floor(i*10+z*10+x)%4!==0);
      poly(this.g,[this.project(x+i,y+d,z),this.project(x+i+.27,y+d,z),this.project(x+i+.27,y+d,z+.29),this.project(x+i,y+d,z+.29)],on?0xd4b985:0x172b36,on?.68:1)
    }
    for(let i=.34;i<d-.18;i+=.57)for(let z=.38;z<h-.18;z+=.62){
      poly(this.g,[this.project(x+w,y+i,z),this.project(x+w,y+i+.29,z),this.project(x+w,y+i+.29,z+.29),this.project(x+w,y+i,z+.29)],(Math.floor(i*10+z*10+y)%3!==0)?0x94b6bb:0x152a32,.72)
    }
    // Parapet, roof vents and utility box.
    this.ground(x+.13,y+.13,w-.26,d-.26,shade(color,.81),1,h+.015);
    const roof=this.quad(x+.13,y+.13,w-.26,d-.26,h+.05);
    for(let i=0;i<4;i++)this.line(roof[i],roof[(i+1)%4],0xa7b0aa,.62,Math.max(1,this.t*.03));
    poly(this.g,this.quad(x+.4,y+.4,.68,.65,h+.04),0x293d45);
    poly(this.g,this.quad(x+.46,y+.46,.55,.51,h+.05),0x81979a);
    for(let n=0;n<3;n++)this.line(this.project(x+.5,y+.5+n*.12,h+.06),this.project(x+.95,y+.5+n*.12,h+.06),0x303f46,1);
    if(this.mode!=='mission'){const pt=this.project(x+w*.5,y+d*.55,h+.1);const label=this.scene.add.text(pt.x,pt.y,b.name,{fontFamily:'Arial',fontSize:Math.max(10,this.t*.28),fontStyle:'bold',color:'#a9bfbe'}).setOrigin(.5).setDepth(-90).setAlpha(.8);this.labels.push(label)}
  }
  /** Tegn et træ. */
  tree(x,y){const p=this.project(x,y);const r=this.t*.23;this.g.fillStyle(0x061013,.6).fillEllipse(p.x+5,p.y+5,r*3,r*1.25);this.g.lineStyle(Math.max(2,this.t*.08),0x68584a).lineBetween(p.x,p.y,p.x,p.y-r*2);this.g.fillStyle(0x294b42).fillCircle(p.x,p.y-r*2,r*1.5);this.g.fillStyle(0x3e6651).fillCircle(p.x-r*.36,p.y-r*2.35,r*1.1);this.g.fillStyle(0x60806a,.45).fillCircle(p.x-r*.6,p.y-r*2.65,r*.65)}
  /** Tegn et køretøj. */
  car(x,y,police=false){const t=this.t;const p=this.project(x,y);this.g.fillStyle(0x061116,.75).fillEllipse(p.x,p.y+t*.17,t*1.65,t*.58);
    this.block(x-.57,y-.27,1.14,.54,.25,police?0xc1ced0:0x536e76);
    const q=this.quad(x-.25,y-.23,.48,.46,.39);poly(this.g,q,0x283e49,1,0x7d9196);
    if(police){poly(this.g,this.quad(x-.07,y-.25,.12,.25,.42),0x578be0);poly(this.g,this.quad(x-.07,y,.12,.25,.42),0xe47068)}
  }
  /** Tegn et cover-objekt. */
  coverProp(x,y){this.block(x+.08,y+.12,.26,.75,.53,0x89958b);this.ground(x+.1,y+.18,.22,.11,0xd3c18b,.9,.55);this.ground(x+.1,y+.48,.22,.11,0xd3c18b,.9,.55)}
  /** Tegn fabriksudstyr, containere og vegetation efter kortets faktiske forhindringer. */
  terrainObject(b){
    const {x,y,w,d,h,color,kind}=b;
    if(kind==='tree'){this.tree(x+.5,y+.5);return}
    if(kind==='warehouse'||kind==='cabin'){this.building(b);return}
    this.ground(x+.12,y+.12,w,d,0x070d10,.32);
    this.block(x,y,w,d,h,color);
    if(kind==='container'){
      for(let i=.18;i<w;i+=.3)this.line(this.project(x+i,y+d,.05),this.project(x+i,y+d,h-.04),0x293a3e,.65,1);
      this.ground(x+.1,y+.12,w-.2,d-.24,shade(color,.85),1,h+.02);
      this.ground(x+.13,y+.2,.22,d-.4,0xa9a89a,.8,h+.035);
    }else if(kind==='machine'){
      this.block(x+.2,y+.2,Math.max(.4,w-.4),Math.max(.4,d-.4),h+.28,0x526265);
      for(let i=.4;i<w-.15;i+=.6)this.ground(x+i,y+.35,.25,.3,0xbaaa73,.9,h+.3);
      this.line(this.project(x+.2,y+d,h*.6),this.project(x+w-.2,y+d,h*.6),0xacac77,.7,2);
    }else if(kind==='wall'){
      this.ground(x+.07,y+.07,w-.14,d-.14,0x99978a,.8,h+.015);
    }
  }
  /** Terrænspecifik grafik: produktionsgulv, kaj/vand eller skovsti. */
  drawTerrain(){
    const layout=this.layout,g=this.g;
    const palettes={factory:[0x57595a,0x525654,0x5e6058],gravel:[0x45473c,0x505045],concrete:[0x566367,0x4c595c],quay:[0x909087,0x838981],pier:[0x77705e,0x797664],water:[0x234d62,0x2a5a70,0x24536b],trail:[0x988466,0x88765d],grass:[0x3c5637,0x47633d,0x506447],mud:[0x625747,0x554d40]};
    for(let x=-2;x<this.size+2;x++)for(let y=-2;y<this.size+2;y++){
      const outside=x<0||y<0||x>=this.size||y>=this.size,type=outside?'water':surfaceAt(layout,x,y),colors=outside&&layout.terrain!=='dock'?[0x172b29]:palettes[type]||palettes.concrete;
      this.ground(x,y,1,1,colors[Math.abs(x*31+y*17)%colors.length]);
      if(outside)continue;
      if(type==='water'){
        if((x+y)%3===0)this.line(this.project(x+.15,y+.45),this.project(x+.85,y+.45),0x8bc2cd,.47,1);
      }else if(type==='factory'){
        if(x%5===0)this.ground(x+.05,y,.07,1,0xb7a269,.6);
        if((x*11+y*7)%29===0)this.ground(x+.12,y+.17,.52,.28,0x313935,.55);
      }else if(type==='quay'||type==='pier'){
        if(x%3===0)this.ground(x+.04,y,.08,1,0xd4c5a0,.62);
        if(type==='pier'&&(y===4||y===7||y===17||y===20||y===30||y===33))this.ground(x,y+.07,1,.10,0xdfbb6e,.75);
      }else if(type==='grass'||type==='mud'){
        const p=this.project(x+.3,y+.65);g.fillStyle(type==='grass'?0x78916a:0x9d8a70,.3).fillEllipse(p.x,p.y,5,2);
      }
    }
    const items=layout.buildings.map(b=>({depth:b.x+b.y+b.w+b.d,draw:()=>this.terrainObject(b)}));
    
    // Visuelle kraner på kajen; deres fod placeres på eksisterende blokerede containere.
    if(layout.terrain==='dock')for(const [x,y] of [[22,6],[22,17],[22,31]]){
      items.push({depth:x+y+2,draw:()=>{this.block(x+.3,y+.1,.30,.30,4.2,0xbe9d50);this.block(x+.3,y+.1,2.4,.22,4.35,0xc0ad67);this.line(this.project(x+2.55,y+.2,4.35),this.project(x+2.55,y+.2,2.1),0xc7c8bd,.85,1.4)}});
    }
    items.sort((a,b)=>a.depth-b.depth).forEach(i=>i.draw());
    const border=this.quad(0,0,this.size,this.size);for(let i=0;i<4;i++)this.line(border[i],border[(i+1)%4],0xa6b6ac,.35,1.5);
  }
  /** Gentegn statisk by, bygninger, veje og sektormarkeringer. */
  draw(){
    const {width:w,height:h}=this.scene.scale;
    const signature=[this.t,this.ox,this.oy,this.mode==='mission'?'':w+':'+h].join(':');
    if(this.baked&&this.bakeSignature===signature)return;
    this.g.clear();this.labels.forEach(l=>l.destroy());this.labels=[];
    if(this.baked){this.baked.destroy();this.scene.textures.remove(this.textureKey);this.baked=null}
    try{
      const canvas=new EnvironmentPainter(this,isWalkable).draw();
      this.scene.textures.addCanvas(this.textureKey,canvas);
      this.baked=this.scene.add.image(0,0,this.textureKey).setOrigin(0).setDepth(-100);
      this.bakeSignature=signature;
      return;
    }catch(error){console.warn('Environment texture fallback:',error);if(this.scene.textures.exists(this.textureKey))this.scene.textures.remove(this.textureKey)}
    // Fallback ved manglende Canvas 2D-understøttelse.
    if(this.mode!=='mission')this.g.fillStyle(0x101f25).fillRect(0,0,w,h);
    if(this.layout.terrain){this.drawTerrain();return}
    // Tiled streets, sidewalks, and crosswalks.
    for(let x=-3;x<this.size+3;x++)for(let y=-3;y<this.size+3;y++){
      const road=[0,5,6,12].includes((x%13+13)%13)||[0,5,6,12].includes((y%13+13)%13)||x===4||x===8||x===9||y===4||y===9||y===10;
      const outside=x<0||y<0||x>=this.size||y>=this.size;
      const palette=outside?[0x1b2c31,0x1e3034]:road?[0x293b40,0x2d3e42]:[0x4b5859,0x465657,0x414f51];
      this.ground(x,y,1,1,palette[Math.abs(x*31+y*17)%palette.length]);
      const q=this.quad(x,y,1,1);if(!road&&!outside){this.line(q[0],q[1],0x819091,.15);this.line(q[0],q[3],0x819091,.15)}
    }
    for(let i=0;i<this.size;i+=2)for(let k=0;k<this.size;k+=13){if(k+5<this.size){this.ground(k+5.96,i,.055,.6,0xc0ad7b,.50);this.ground(i,k+5.97,.6,.055,0xc0ad7b,.50)}}
    for(let i=0;i<6;i++)this.ground(4.08+i*.31,6.1,.15,.8,0xc2cebd,.63);
    for(let i=0;i<6;i++)this.ground(8.15+i*.3,3.55,.14,.67,0xc2cebd,.58);
    // Small plaza.
    if(this.layout===MENU_LAYOUT||this.layout===MAPS[0]){this.ground(6,6,2,3,0x5b6863);this.ground(6.15,6.15,1.7,2.7,0x53625c);}
    this.ground(6.18,7.4,1.64,.12,0x9ea28c,.6);
    const items=this.layout.buildings.map(b=>({depth:b.x+b.y+b.w+b.d,draw:()=>b.kind?this.terrainObject(b):this.building(b)}));
    for(const [x,y] of [[3.5,3.45],[6.4,7.7],[7.6,8.35],[3.3,8.75],[8.65,12.5],[11.3,5.9],[1.3,4.2]])if(isWalkable(Math.floor(x),Math.floor(y),this.layout))items.push({depth:x+y,draw:()=>this.tree(x,y)});
    for(const [x,y,police] of [[4.4,8.4,true],[7.2,4.3,false],[9.3,8.4,true],[6.7,10.6,false]])if(isWalkable(Math.floor(x),Math.floor(y),this.layout))items.push({depth:x+y,draw:()=>this.car(x,y,police)});
    if(this.mode==='mission')for(const {x:dx,y:dy} of districtOffsets){for(const [a,b] of [[5.3,3.8],[7.6,6.8],[11.3,6.5],[5.3,10.8]]){const x=dx+a,y=dy+b;if(isWalkable(Math.floor(x),Math.floor(y),this.layout))items.push({depth:x+y,draw:()=>this.tree(x,y)})}for(const [a,b] of [[5.8,2.4],[2.5,6.6],[10.5,6.5]]){const x=dx+a,y=dy+b;if(isWalkable(Math.floor(x),Math.floor(y),this.layout))items.push({depth:x+y,draw:()=>this.car(x,y,false)})}}
    
    items.sort((a,b)=>a.depth-b.depth).forEach(i=>i.draw());
    // Border of playable area.
    const corners=this.quad(0,0,this.size,this.size);for(let i=0;i<4;i++)this.line(corners[i],corners[(i+1)%4],0x8daba8,.3,1.5)
  }
  /** Tegn mørket over de ukendte og tidligere udforskede felter. */
  drawFog(g,fog){
    g.clear();
    // One polygon per hidden tile, plus roof/facade silhouettes for buildings.
    const dark=0x071117,dim=0x111f28;
    for(let y=0;y<this.size;y++)for(let x=0;x<this.size;){
      const state=fog.state(x,y);let end=x+1;while(end<this.size&&fog.state(end,y)===state)end++;
      if(state!==2)poly(g,this.quad(x,y,end-x,1),state===0?dark:dim,state===0?.86:.33);x=end;
    }
    for(const b of this.layout.buildings){
      let state=0;for(let y=b.y;y<b.y+b.d;y++)for(let x=b.x;x<b.x+b.w;x++)state=Math.max(state,fog.state(x,y));
      if(state===2)continue;
      const color=state?dim:dark,alpha=state?.37:.89;
      if(b.kind==='tree'){const p=this.project(b.x+.5,b.y+.5);g.fillStyle(color,alpha).fillEllipse(p.x,p.y-this.t*.95,this.t*1.78,this.t*2.15);continue}
      const q=this.quad(b.x,b.y,b.w,b.d),t=this.quad(b.x,b.y,b.w,b.d,b.h);
      poly(g,[q[1],q[2],t[2],t[1]],color,alpha);poly(g,[q[2],q[3],t[3],t[2]],color,alpha);poly(g,t,color,alpha);
    }
  }
  /** Tegn dekorative introeffekter. */
  animate(time,motion){this.fx.clear();if(!motion||this.mode==='mission')return;
    for(const [i,p] of [[0,this.project(4.4,8.4,.45)],[1,this.project(9.3,8.4,.45)]]){
      const color=Math.sin(time/420+i*1.9)>0?0x4d83ff:0xf05250;
      for(let j=6;j>=1;j--)this.fx.fillStyle(color,.018).fillCircle(p.x,p.y,this.t*j*.56);
      this.fx.fillStyle(color,.94).fillCircle(p.x,p.y,Math.max(2,this.t*.1))
    }
  }
  /** Frigør scenens grafikobjekter og labels. */
  destroy(){if(this.baked){this.baked.destroy();this.scene.textures.remove(this.textureKey);this.baked=null}this.g.destroy();this.fx.destroy();this.labels.forEach(l=>l.destroy())}
}
