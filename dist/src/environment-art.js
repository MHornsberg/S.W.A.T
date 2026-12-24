/**
 * MILJØGRAFIK – rent visuelt lag for IsometricWorld.
 * Kortets logiske geometri, synslinjer, civile, cover og pathfinding ændres IKKE.
 * Materialer fra originalt atlas projiceres på grund, facader og tage i Canvas 2D.
 * Hele den statiske scene bages én gang til en tekstur; Phaser tegner ét billede
 * i stedet for tusindvis af grafiske primitiver i hvert frame.
 */
import {surfaceAt} from './terrains.js';
import {districtPlan} from './district-plan.js';
import {vehiclePlacement,vehicleProfile,vehicleTransform,parkingMarks} from './vehicle-art.js';
import {preloadCommonAssets,drawCommonBuilding} from './asset-library.js';
export const LOCATION_KEY='location-props';
export const OPERATION_KEY='operation-props',TRUCK_KEY='operation-truck',PATROL_KEY='operation-patrol';
export const PASSENGER_KEY='passenger-vehicles';
export const MATERIAL_KEY='environment-materials',PROPS_KEY='environment-props';
export const MATERIALS=['asphalt','concrete','brick','wall','roof','slate','metal','factory','gravel','water','grass','dirt','wood','rust','glass','cobble'];
const FALLBACK={asphalt:'#4e5050',concrete:'#989990',brick:'#966b58',wall:'#878b85',roof:'#565c60',slate:'#656f73',metal:'#889598',factory:'#777b78',gravel:'#807c6d',water:'#345c67',grass:'#4b6242',dirt:'#827051',wood:'#8b765d',rust:'#89745f',glass:'#526e7c',cobble:'#8b8b83'};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const hash=(x,y,n=0)=>{const a=Math.sin(x*71.37+y*39.17+n*22.671)*45678.376;return a-Math.floor(a)};
const rgb=c=>'#'+Number(c??0x858b88).toString(16).padStart(6,'0').slice(-6);
const makeCanvas=(w,h)=>{const canvas=document.createElement('canvas');canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);return canvas};
const point=(x,y)=>({x,y});
const textureSource=(scene,key)=>scene.textures.exists(key)?scene.textures.get(key).getSourceImage():null;
/** Indlæses selvstændigt i intro- og missionsscenen. */
export function preloadEnvironment(scene){
 preloadCommonAssets(scene);
 if(!scene.textures.exists(MATERIAL_KEY))scene.load.image(MATERIAL_KEY,'./assets/environment-materials.png');
 if(!scene.textures.exists(LOCATION_KEY))scene.load.image(LOCATION_KEY,'./assets/location-props.png');
 if(!scene.textures.exists(OPERATION_KEY))scene.load.image(OPERATION_KEY,'./assets/operation-props.png');
 if(!scene.textures.exists(PROPS_KEY))scene.load.image(PROPS_KEY,'./assets/environment-props.png');
 if(!scene.textures.exists(PASSENGER_KEY))scene.load.image(PASSENGER_KEY,'./assets/passenger-vehicles.png');
}
/** Udtræk en regulær celle fra atlas. Undgå bleed ved at udelade kanten. */
function materialCell(src,index){
 const cell=makeCanvas(160,160),c=cell.getContext('2d',{alpha:false});
 if(src){
  const w=src.width/4,h=src.height/4;const margin=2;
  c.drawImage(src,index%4*w+margin,Math.floor(index/4)*h+margin,w-margin*2,h-margin*2,0,0,160,160);
 }else{
  c.fillStyle=FALLBACK[MATERIALS[index]];c.fillRect(0,0,160,160);
  for(let i=0;i<6500;i++){const x=hash(index,i,2)*160,y=hash(index,i,3)*160;c.fillStyle=hash(i,index,1)>.48?'#ffffff0d':'#00000012';c.fillRect(x,y,1+hash(i,index,4)*2,1+hash(i,index,5)*2)}
 }
 return cell;
}
/** Fjern gennemsigtig luft i sprite-cellen, så placering og skala har en præcis fod. */
function propCell(source,index,removeBackdrop=false,cols=3,rows=2){
 if(!source)return null;
 const sw=source.width/cols,sh=source.height/rows,canvas=makeCanvas(sw,sh),c=canvas.getContext('2d',{willReadFrequently:true});
 c.drawImage(source,index%cols*sw,Math.floor(index/cols)*sh,sw,sh,0,0,canvas.width,canvas.height);
 const pixels=c.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
 if(removeBackdrop){
  const w=canvas.width,h=canvas.height,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let tail=0;
  const add=i=>{if(i<0||i>=w*h||seen[i])return;seen[i]=1;const k=i*4;
   if(data[k+3]<36||Math.min(data[k],data[k+1],data[k+2])>218&&Math.max(data[k],data[k+1],data[k+2])-Math.min(data[k],data[k+1],data[k+2])<20){data[k+3]=0;queue[tail++]=i}};
  for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
  for(let head=0;head<tail;head++){const i=queue[head],x=i%w;if(x>0)add(i-1);if(x<w-1)add(i+1);add(i-w);add(i+w)}
  c.putImageData(pixels,0,0);
 }
 let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]>35){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 if(maxX<minX)return null;
 const cropped=makeCanvas(maxX-minX+1,maxY-minY+1);
 cropped.getContext('2d').drawImage(canvas,minX,minY,cropped.width,cropped.height,0,0,cropped.width,cropped.height);
 cropped.vehicleCrop={x:minX,y:minY};
 return cropped;
}
/** Separat tekstur til responskøretøjets ankomstanimation. */
export function registerOperationTruck(scene){
 if(!scene.textures.exists(TRUCK_KEY)){const canvas=propCell(textureSource(scene,OPERATION_KEY),0,true);if(canvas)scene.textures.addCanvas(TRUCK_KEY,canvas);}
 if(!scene.textures.exists(PATROL_KEY)){const canvas=propCell(textureSource(scene,PROPS_KEY),0);if(canvas)scene.textures.addCanvas(PATROL_KEY,canvas);}
}
/** Skift farve og tekstur uden at ændre den logiske terræntype. */
export function materialForSurface(type){
 return ({urban:'asphalt',factory:'factory',gravel:'gravel',concrete:'concrete',quay:'concrete',pier:'wood',water:'water',trail:'dirt',grass:'grass',mud:'dirt'})[type]||'concrete';
}
/** En enkel sammenhængende vejakse: mærker skal aldrig løbe ind i en bygning. */
export function streetAxisClear(layout,x,y,direction,walkable){
 if(direction==='x')return walkable(x,y,layout)&&walkable(x,y-1,layout)&&walkable(x+1,y,layout);
 return walkable(x,y,layout)&&walkable(x-1,y,layout)&&walkable(x,y+1,layout);
}
/** Bager miljøet med præcis samme projektion som fog, figurer og musens input. */
export class EnvironmentPainter {
 constructor(world,walkable){
  this.world=world;this.layout=world.layout;this.t=world.t;this.n=world.size;this.walkable=walkable;
  const {width,height}=world.scene.scale;
  this.canvas=makeCanvas(world.mode==='mission'?world.ox*2:width,world.mode==='mission'?world.oy+world.size*2*world.t*.48+180:height);
  this.ctx=this.canvas.getContext('2d',{alpha:false});
  this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality='high';
  const src=textureSource(world.scene,MATERIAL_KEY),props=textureSource(world.scene,PROPS_KEY);
  this.materials=Object.fromEntries(MATERIALS.map((name,i)=>[name,materialCell(src,i)]));
  this.patterns=Object.fromEntries(MATERIALS.map(name=>[name,this.ctx.createPattern(this.materials[name],'repeat')]));
  this.props=Array.from({length:6},(_,i)=>propCell(props,i));
  this.passengerProps=Array.from({length:6},(_,i)=>propCell(textureSource(world.scene,PASSENGER_KEY),i));
  this.operationProps=Array.from({length:6},(_,i)=>propCell(textureSource(world.scene,OPERATION_KEY),i,true));
  this.locationProps=Array.from({length:12},(_,i)=>propCell(textureSource(world.scene,LOCATION_KEY),i,true,4,3));
  this.cityKind=world.layout.terrain||'urban';
  this.district=this.layout.roads&&world.mode==='mission'?districtPlan(this.layout):null;
  this.buildings=this.layout.buildings;
 }
 p(x,y,z=0){return this.world.project(x,y,z)}
 polygon(points,color,stroke=null,width=1){
  const c=this.ctx;c.beginPath();points.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();
  if(color){c.fillStyle=color;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 }
 line(a,b,color,width=1){
  const c=this.ctx;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 /** Affin projektion af 2D-materialer på en flade med to lokale akser. */
 plane(origin,u,v,w,h,draw){
  if(w<=0||h<=0)return;const c=this.ctx;c.save();c.transform((u.x-origin.x)/w,(u.y-origin.y)/w,(v.x-origin.x)/h,(v.y-origin.y)/h,origin.x,origin.y);
  c.beginPath();c.rect(0,0,w,h);c.clip();draw(c);c.restore();
 }
 material(c,name,x,y,w,h,repeat=1,tint=null,darkness=0){
  if(w<=0||h<=0)return;
  c.fillStyle=FALLBACK[name]||'#697477';c.fillRect(x,y,w,h);
  c.save();
  c.translate(x,y);
  c.scale(repeat/160,repeat/160);
  c.fillStyle=this.patterns[name]||FALLBACK[name];
  c.fillRect(0,0,w*160/repeat,h*160/repeat);
  c.restore();
  if(tint){c.fillStyle=tint;c.fillRect(x,y,w,h)}
  if(darkness){c.fillStyle='rgba(8,15,20,'+darkness+')';c.fillRect(x,y,w,h)}
 }
 groundPlane(x,y,w,d,draw,z=0){this.plane(this.p(x,y,z),this.p(x+w,y,z),this.p(x,y+d,z),w,d,draw)}
 groundMaterial(x,y,w,d,name,repeat=2,tint=null,dark=0,z=0){
  this.groundPlane(x,y,w,d,c=>this.material(c,name,0,0,w,d,repeat,tint,dark),z);
 }
 groundColor(x,y,w,d,color,z=0){if(w<=0||d<=0)return;this.polygon(this.world.quad(x,y,w,d,z),color)}
 /** Stænk, slid og linjer lægges i samme koordinatsystem som underlaget. */
 groundLine(x,y,x2,y2,c,width=.035){
  this.line(this.p(x,y),this.p(x2,y2),c,Math.max(.7,this.t*width));
 }
 groundOval(x,y,rx,ry,color){
  const c=this.ctx,p=this.p(x,y);c.save();c.translate(p.x,p.y);c.scale(1,.48);c.fillStyle=color;c.beginPath();c.ellipse(0,0,rx*this.t,ry*this.t,0,0,2*Math.PI);c.fill();c.restore();
 }
 shadow(x,y,w,d,h,opacity=.24){
  const a=this.p(x,y),c=this.ctx;c.save();c.filter='blur('+Math.max(1,this.t*.055)+'px)';
  this.polygon([a,this.p(x+w,y),this.p(x+w+h*.43,y+d+h*.40),this.p(x+h*.43,y+d+h*.40)],'rgba(13,20,20,'+opacity+')');c.restore();
 }
 /** Tydelige fortove og kantsten følger bygningernes virkelige logiske footprint. */
 sidewalks(){
  const n=this.n;
  for(const b of this.buildings){
   const {x,y,w,d}=b;
   // Gående har fortsat de samme spillefelter. Fortovet er alene tegnet.
   for(const [a,q,ww,dd] of [[x-.30,y-.30,w+.60,.30],[x-.30,y+d,w+.60,.30],[x-.30,y,.30,d],[x+w,y,.30,d]]){
    const l=clamp(a,0,n),top=clamp(q,0,n),r=clamp(a+ww,0,n),bot=clamp(q+dd,0,n);
    if(r>l&&bot>top){this.groundMaterial(l,top,r-l,bot-top,'concrete',.74,'rgba(216,207,186,.14)',.10);this.groundColor(l,top,r-l,Math.min(.045,bot-top),'rgba(223,226,217,.78)');this.groundColor(l,Math.max(top,bot-.05),r-l,Math.min(.05,bot-top),'rgba(27,30,30,.63)')}
   }
   for(let i=.72;i<w;i+=.72){this.groundLine(x+i,y+d+.02,x+i,y+d+.27,'rgba(46,50,48,.38)',.012);if(y>.3)this.groundLine(x+i,y-.25,x+i,y-.02,'rgba(46,50,48,.35)',.012)}
   for(let i=.72;i<d;i+=.72){this.groundLine(x+w+.02,y+i,x+w+.27,y+i,'rgba(46,50,48,.35)',.012)}
  }
 }
 /** Asfalt og vejstriber – ingen synligt ternet grid / ingen kantlinjer gennem huse. */
 cityGround(){
  const n=this.n;
  if(this.layout.roads){
   // Ground plane is large enough to cover the full camera rectangle.
   this.groundMaterial(-58,-58,n+116,n+116,'grass',2.15,'rgba(99,100,77,.10)',.09);
   this.groundMaterial(0,0,n,n,'grass',1.9,'rgba(120,115,86,.12)',.08);
   for(const g of this.district?.blocks||[])this.groundMaterial(g.x,g.y,g.w,g.d,'grass',1.7,null,.08);
   for(const g of this.district?.paths||[])this.groundMaterial(g.x,g.y,g.w,g.d,g.material,.74,null,.08);
   for(const g of this.layout.grounds||[]){
    this.groundMaterial(g.x,g.y,g.w,g.d,g.material,g.material==='grass'?1.5:g.material==='cobble'?.65:1.15,null,.04);
    // Distinct planted pocket gardens framed with a low border, not bare terrain.
    if(g.material==='grass'&&g.w>=2&&g.d>=2){
     const x=g.x,y=g.y,w=g.w,d=g.d;
     this.groundColor(x,y,w,.07,'#b3b3a5');this.groundColor(x,y+d-.07,w,.07,'#878d80');
     this.groundColor(x,y,.07,d,'#b3b3a5');this.groundColor(x+w-.07,y,.07,d,'#878d80');
    }
   }
   const roads=this.district?.roads||this.layout.roads,inside=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.d;
   // First draw continuous sidewalks, then asphalt. Intersections do not paint markings over one another.
   for(const r of roads){
    if(r.axis==='x'){
     this.groundMaterial(r.x,r.y-.44,r.w,r.d+.88,'concrete',.52,null,.08);
     this.groundColor(r.x,r.y-.08,r.w,.08,'#b9b9ae');this.groundColor(r.x,r.y+r.d,r.w,.08,'#b9b9ae');
    }else{
     this.groundMaterial(r.x-.44,r.y,r.w+.88,r.d,'concrete',.52,null,.08);
     this.groundColor(r.x-.08,r.y,.08,r.d,'#b9b9ae');this.groundColor(r.x+r.w,r.y,.08,r.d,'#b9b9ae');
    }
   }
   for(const r of roads)this.groundMaterial(r.x,r.y,r.w,r.d,'asphalt',1.8,'rgba(62,65,58,.12)',.09);
   for(const r of roads){
    const len=r.axis==='x'?r.w:r.d;
    for(let i=0;i<len;i+=.9){
     const x=r.axis==='x'?r.x+i:r.x+r.w/2,y=r.axis==='x'?r.y+r.d/2:r.y+i;
     if(roads.some(other=>other!==r&&inside(other,x+.25,y+.25)))continue;
     if(r.axis==='x'){
      this.groundColor(x,r.y+.10,.85,.042,'#bfc0ad');this.groundColor(x,r.y+r.d-.11,.85,.042,'#bfc0ad');
      if(i%1.8<.96)this.groundColor(x,y,.55,.045,'#d7c798');
     }else{
      this.groundColor(r.x+.10,y,.042,.85,'#bfc0ad');this.groundColor(r.x+r.w-.11,y,.042,.85,'#bfc0ad');
      if(i%1.8<.96)this.groundColor(x,y,.045,.55,'#d7c798');
     }
    }
   }
   for(const b of this.buildings.filter(b=>!b.kind||b.kind==='warehouse')){
    this.groundMaterial(b.x-.22,b.y-.22,b.w+.44,b.d+.44,'concrete',.8,'rgba(217,215,201,.13)',.10);
   }
   for(const p of this.layout.parking||[]){
    const a=p.access;
    if(a)this.groundMaterial(a.x,a.y,a.w,a.d,'asphalt',1.4,null,.08);
    this.groundMaterial(p.x,p.y,p.w,p.d,'asphalt',1.4,'rgba(84,86,80,.11)',.08);
    for(const b of parkingMarks(this.layout,p)){
     if(b.axis==='y'){this.groundColor(b.x,b.y,.04,b.d,'#e1e2d6');this.groundColor(b.x+b.w-.04,b.y,.04,b.d,'#e1e2d6');this.groundColor(b.x,b.y+b.d-.04,b.w,.04,'#e1e2d6');}
     else{this.groundColor(b.x,b.y,b.w,.04,'#e1e2d6');this.groundColor(b.x,b.y+b.d-.04,b.w,.04,'#e1e2d6');this.groundColor(b.x,b.y,.04,b.d,'#e1e2d6');}
    }
   }
   for(const c of [...(this.layout.crosswalks||[]),...(this.district?.crosswalks||[])]){
    const count=Math.floor((c.axis==='x'?c.w:c.d)/.28);
    for(let i=0;i<count;i++)if(c.axis==='x')this.groundColor(c.x+.08+i*.28,c.y+.1,.15,c.d-.2,'#d9dcd2');else this.groundColor(c.x+.1,c.y+.08+i*.28,c.w-.2,.15,'#d9dcd2');
   }
   // Details only on real road surfaces, not on walkways or grass.
   for(const r of roads)for(let y=r.y;y<r.y+r.d;y++)for(let x=r.x;x<r.x+r.w;x++)if(hash(x,y,13)<.024){
    this.groundOval(x+.53,y+.49,.18,.18,'rgba(15,21,21,.78)');this.groundOval(x+.53,y+.49,.135,.135,'#777c78');
   }
   return;
  }
  this.groundMaterial(-3,-3,n+6,n+6,'asphalt',2.4,'rgba(97,101,96,.10)',.13);
  this.sidewalks();
  // Hovedgader på tværs af distrikter, med separate striber, kryds og parkering.
  for(let k=0;k<n;k+=13){
   for(const axis of [k+6,k+12]){
    if(axis>=n)continue;
    for(let i=0;i<n;i++){
     if(i%3!==0&&streetAxisClear(this.layout,axis,i,'y',this.walkable)&&i%13!==5&&i%13!==6&&i%13!==12)
      this.groundColor(axis+.01,i+.12,.046,.68,'rgba(229,219,179,.81)');
     if(i%3!==0&&streetAxisClear(this.layout,i,axis,'x',this.walkable)&&i%13!==5&&i%13!==6&&i%13!==12)
      this.groundColor(i+.12,axis+.01,.68,.046,'rgba(229,219,179,.81)');
    }
   }
  }
  // Fodgængerfelter kun på åbne flader. De er malede, ikke ekstra barrierer.
  for(let dx=0;dx<n;dx+=13)for(let dy=0;dy<n;dy+=13){
   const x=dx+5,y=dy+5;
   if([x,x+1,x+2].every(a=>this.walkable(a,y,this.layout)))for(let i=0;i<8;i++)this.groundColor(x+.12+i*.31,y+.24,.17,.70,'rgba(228,225,209,.78)');
   if([y,y+1,y+2].every(a=>this.walkable(x+3,a,this.layout)))for(let i=0;i<8;i++)this.groundColor(x+3+.13,y+.16+i*.31,.70,.16,'rgba(228,225,209,.78)');
  }
  // Parkering langs åbne strækninger, brønddæksler, afløb og naturlige asfaltreparationer.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   if(!this.walkable(x,y,this.layout))continue;
   const r=hash(x,y,2);
   if(r<.055){
    this.groundOval(x+.53,y+.49,.18,.18,'rgba(15,21,21,.78)');
    this.groundOval(x+.53,y+.49,.135,.135,'#777c78');
    for(let z=0;z<3;z++)this.groundLine(x+.42,y+.42+z*.065,x+.64,y+.42+z*.065,'#343c3e',.016);
   }else if(r<.11){
    this.groundColor(x+.15,y+.18,.58,.42,'rgba(12,21,22,.20)');
    this.groundLine(x+.10,y+.66,x+.75,y+.75,'rgba(12,20,22,.4)',.02);
   }
   if(x%13===4&&y%3===0&&this.walkable(x+1,y,this.layout)){
    this.groundLine(x+.42,y+.15,x+.94,y+.15,'rgba(231,229,214,.55)',.028);
    this.groundLine(x+.94,y+.15,x+.94,y+.91,'rgba(231,229,214,.55)',.028);
   }
   // Subtle cracking at asphalt repair edges, not repeated tile boundaries.
   if(r>.94){
    this.groundLine(x+.18,y+.56,x+.45,y+.42,'rgba(15,19,21,.45)',.021);
    this.groundLine(x+.45,y+.42,x+.68,y+.60,'rgba(15,19,21,.45)',.018);
    this.groundLine(x+.45,y+.42,x+.57,y+.17,'rgba(15,19,21,.36)',.014);
   }
  }
  // Plazas are recognizably paved stone instead of plain colored rectangles.
  for(let dx=0;dx<n;dx+=13)for(let dy=0;dy<n;dy+=13){
   const x=dx+6,y=dy+6;if(this.walkable(x,y,this.layout)&&this.walkable(x+1,y,this.layout)&&this.walkable(x,y+1,this.layout)&&this.walkable(x+1,y+1,this.layout)){
    this.groundMaterial(x+.20,y+.18,1.56,1.58,'cobble',1.25,'rgba(202,197,173,.12)',.15);
    this.groundLine(x+.20,y+.19,x+1.76,y+.19,'rgba(214,221,203,.58)',.025);
    this.groundColor(x+.29,y+.30,.70,.57,'#969c8d');
    this.groundMaterial(x+.34,y+.35,.60,.47,'grass',.65,'rgba(111,132,67,.12)',.13);
    this.groundColor(x+.29,y+.84,.70,.03,'#545d51');
   }
  }
 }
 /** Terrænlag: variation i materialer, ikke i bevægelses- eller kollisionsregler. */
 terrainGround(){
  const n=this.n,kind=this.cityKind;
  const base=kind==='dock'?'water':kind==='woodland'?'grass':'gravel';
  this.groundMaterial(-58,-58,n+116,n+116,base,3.8,null,.10);
  if(kind==='factory'){
   this.groundMaterial(2,3,37,34,'factory',3.3,'rgba(155,151,134,.06)',.12);
   // Gulvmærker og udslidte ganglinjer mellem produktionszoner.
   for(let x=2;x<n-2;x++)for(let y=3;y<n-3;y++){
    if(!this.walkable(x,y,this.layout))continue;
    if((x===5||x===11||x===23||x===37)&&y%3!==1)this.groundColor(x+.04,y,.055,.89,'rgba(219,181,83,.70)');
    if((y===15||y===17||y===28)&&x%4!==1)this.groundColor(x,y+.05,.92,.05,'rgba(233,214,152,.60)');
    if(hash(x,y,1)<.07){this.groundOval(x+.5,y+.5,.40,.29,'rgba(35,42,38,.22)');this.groundOval(x+.45,y+.56,.22,.11,'rgba(21,27,24,.24)')}
   }
  }else if(kind==='dock'){
   this.groundMaterial(0,0,23,n,'concrete',3.1,'rgba(179,180,167,.11)',.12);
   this.groundMaterial(23,0,3,n,'concrete',1.8,'rgba(206,196,169,.18)',.08);
   this.groundColor(25.84,0,.16,n,'rgba(91,86,68,.80)');
   this.groundColor(25.90,0,.045,n,'rgba(233,224,184,.85)');
   for(const y of [4,17,30]){
    this.groundMaterial(26,y,n-26,4,'wood',1.6,'rgba(116,104,89,.06)',.08);
    this.groundColor(26,y,n-26,.10,'#b4a07b');this.groundColor(26,y+3.90,n-26,.10,'#80705b');
    for(let x=26;x<n;x+=.82)this.groundLine(x,y+.11,x,y+3.88,'rgba(53,42,32,.52)',.018);
    for(let x=26.5;x<n;x+=2.8){this.groundOval(x,y+.18,.1,.1,'#3b4141');this.groundOval(x,y+3.82,.1,.1,'#3b4141')}
   }
   // Vandspejl og små lysbølger ved land; vand er stadig ikke gangbart.
   for(let x=26;x<n;x++)for(let y=0;y<n;y++){
    if(surfaceAt(this.layout,x,y)!=='water')continue;
    if(hash(x,y,4)>.51)this.groundLine(x+.06,y+.4,x+.64,y+.4,'rgba(192,225,226,.27)',.015);
   }
   for(let y=0;y<n;y+=2)if(this.walkable(24,y,this.layout))this.groundColor(24.2,y,.05,1,'rgba(234,207,115,.72)');
  }else{
   // Skovstier er jord, med lappet mos, blade og små sten omkring kanter.
   for(let x=0;x<n;x++)for(let y=0;y<n;y++){
    const type=surfaceAt(this.layout,x,y);
    if(type==='trail')this.groundMaterial(x,y,1,1,'dirt',1.28,'rgba(159,133,91,.12)',.07);
    else if(type==='mud')this.groundMaterial(x,y,1,1,'grass',1.7,'rgba(71,55,34,.24)',.10);
    if(type!=='trail'&&hash(x,y,3)>.66)this.groundOval(x+.27,y+.78,.26,.18,'rgba(96,112,65,.27)');
    if(hash(x,y,0)>.82){
     this.groundOval(x+.45,y+.35,.10,.08,'#777971');this.groundOval(x+.49,y+.30,.065,.045,'#a4a69a');
    }
   }
   for(let x=0;x<n;x++)for(let y=0;y<n;y++)if(surfaceAt(this.layout,x,y)==='trail'&&hash(x,y,6)>.82){
    this.groundLine(x+.2,y+.65,x+.65,y+.7,'rgba(58,52,35,.23)',.035);
   }
  }
 }
 /** Alpha/tekstur på en bygnings væg; lokale koordinater u og højde v. */
 facade(b,side,material,height,industrial){
  const {x,y,w,d}=b,length=side==='x'?w:d,top=side==='x'?this.p(x,y+d,height):this.p(x+w,y,height),u=side==='x'?this.p(x+w,y+d,height):this.p(x+w,y+d,height),v=side==='x'?this.p(x,y+d):this.p(x+w,y);
  this.plane(top,u,v,length,height,c=>{
   this.material(c,material,0,0,length,height,material==='brick'?1.5:2.6,null,side==='x'?.12:.29);
   // Lys under tagkant, sokkel og naturlige bygningssamlinger.
   c.fillStyle='rgba(0,0,0,.23)';c.fillRect(0,0,length,.10);
   c.fillStyle='rgba(183,185,173,.36)';c.fillRect(0,height-.13,length,.12);
   if(industrial){
    // Beton- eller stålbeklædt lagerhal: store rulleporte, høje vinduer.
    for(let i=.2;i<length;i+=.35){c.fillStyle='rgba(13,23,24,.18)';c.fillRect(i,.12,.028,height-.24)}
    for(let i=.42;i<length-.36;i+=.94)this.window(c,i,.25,.58,.25,side,b.x+b.y+i);
    for(let i=.58;i<length-.65;i+=1.55){
     const dw=Math.min(1.05,length-i-.16),dh=Math.min(.92,height-.44);
     if(dw<.47||dh<.3)continue;
     c.fillStyle='#192327';c.fillRect(i-.045,height-dh-.05,dw+.09,dh+.05);
     this.material(c,'metal',i,height-dh,dw,dh,.8,null,.27);
     for(let l=.10;l<dh;l+=.10){c.fillStyle='#323b3c70';c.fillRect(i,height-dh+l,dw,.018)}
     c.fillStyle='#adb0a5';c.fillRect(i,height-dh,dw,.04);c.fillStyle='#222b2e';c.fillRect(i,height-.06,dw,.06);
    }
   }else{
    const modern=b.style==='modern',historic=b.style==='historic',shop=b.style==='shop',civic=b.style==='civic';
    const floors=Math.max(1,Math.round(height/(modern?1.48:1.40))),fh=height/floors;
    const cols=Math.max(1,Math.round(length/(modern?1.12:historic?1.05:1.18))),cw=length/cols;
    if(modern){this.material(c,'glass',0,0,length,height,2.4,'rgba(51,78,91,.38)',side==='x'?.12:.29);}
    else if(historic){c.fillStyle='rgba(151,119,82,.19)';c.fillRect(0,0,length,height);}
    else if(civic){c.fillStyle='rgba(221,220,199,.20)';c.fillRect(0,0,length,height);}
    for(let f=0;f<floors;f++){
     const ground=f===floors-1,store=ground&&(shop||civic||/MARKET|SHOP|GROCERY|CAFE|RESTAURANT|CLINIC|STATION|OFFICE/i.test(b.name));
     for(let i=0;i<cols;i++){
      const ux=i*cw+cw*(modern?.09:.18),ww=cw*(modern?.82:.64),v0=f*fh+fh*(modern?.09:.18);
      if(ground&&i===Math.floor(cols/2)&&(store||historic)){
       this.door(c,ux,f*fh+fh*.13,ww,fh*.87);continue;
      }
      this.window(c,ux,v0,ww,fh*(modern?.80:store?.70:.58),side,b.x*4+b.y+i+f*7,store||modern);
      if(historic&&!ground){
       c.fillStyle='#beac90';c.fillRect(ux-.055,v0-.085,ww+.11,.055);
       c.fillStyle='#a6967a';c.fillRect(ux-.08,v0+fh*.59,ww+.16,.065);
      }
     }
     if(f<floors-1){c.fillStyle=modern?'#66808a':'rgba(210,205,185,.38)';c.fillRect(0,(f+1)*fh-.035,length,modern?.065:.045);}
    }
    if(shop||civic){ // continuous ground-floor canopy / sign frieze
     const band=height-fh+.06;
     c.fillStyle=civic?'#858981':'#374d49';c.fillRect(.08,band,length-.16,.19);
     c.fillStyle='#c9d0bb';c.fillRect(.1,band+.15,length-.2,.025);
     c.font='600 .18px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e7e1d3';
     c.fillText(b.name.slice(0,24),length/2,band+.09,Math.max(.4,length-.35));
    }
    // Downpipes and façade corner strips give surfaces a physical edge.
    c.fillStyle='rgba(171,176,168,.64)';c.fillRect(.06,.08,.04,height-.16);c.fillStyle='rgba(22,28,30,.42)';c.fillRect(.10,.08,.025,height-.16);
   }
  });
 }
 window(c,x,y,w,h,side,seed,store=false){
  if(w<=0||h<=0)return;
  c.fillStyle='#1b272a';c.fillRect(x-.04,y-.045,w+.08,h+.093);
  c.fillStyle='#798585';c.fillRect(x-.018,y-.021,w+.036,h+.042);
  const g=c.createLinearGradient(x,y,x+w,y+h);const light=hash(seed,side==='x'?2:3)>0.84;
  g.addColorStop(0,light?'#c9b789':'#8ba3ad');g.addColorStop(.33,light?'#8f805c':'#526873');g.addColorStop(.62,'#293b45');g.addColorStop(1,'#172a32');
  c.fillStyle=g;c.fillRect(x,y,w,h);
  c.fillStyle='rgba(235,240,233,.17)';c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.65,y);c.lineTo(x+w*.18,y+h);c.lineTo(x,y+h);c.fill();
  c.fillStyle='#9ca5a3';c.fillRect(x+w*.49,y,.020,h);if(store)c.fillRect(x,y+h*.54,w,.025);
  c.fillStyle='#b8b3a5';c.fillRect(x-.04,y+h+.018,w+.08,.035);
  c.fillStyle='rgba(14,22,25,.64)';c.fillRect(x-.02,y+h+.055,w+.04,.023);
 }
 door(c,x,y,w,h){c.fillStyle='#343d3d';c.fillRect(x-.04,y-.04,w+.08,h+.04);this.material(c,'glass',x,y,w,h,.7,null,.22);c.fillStyle='#9b9f99';c.fillRect(x+w*.47,y,.025,h);c.fillRect(x+w*.82,y+h*.58,.06,.02)}
 /** Kasse (klimaanlæg, cover, maskiner) med samme projektion, uden at ændre modellen. */
 box(x,y,w,d,z,h,mat,roof=mat,tint=null){
  const a=this.p(x,y+d,z+h),b=this.p(x+w,y+d,z+h),av=this.p(x,y+d,z);
  this.plane(a,b,av,w,h,c=>this.material(c,mat,0,0,w,h,.85,tint,.18));
  const e=this.p(x+w,y,z+h),f=this.p(x+w,y+d,z+h),ev=this.p(x+w,y,z);
  this.plane(e,f,ev,d,h,c=>this.material(c,mat,0,0,d,h,.85,tint,.33));
  this.groundMaterial(x,y,w,d,roof,1.4,tint,.05,z+h);
  this.line(this.p(x,y+d,z+h),this.p(x+w,y+d,z+h),'rgba(226,230,217,.42)',Math.max(.6,this.t*.020));
  this.line(this.p(x+w,y,z+h),this.p(x+w,y+d,z+h),'rgba(226,230,217,.26)',Math.max(.6,this.t*.020));
 }
 /** Bygninger med varierede facader, tagbelægning, vinduer, porte og skygge. */
 building(b){
  const {x,y,w,d,h}=b,industrial=b.kind==='warehouse'||/FREIGHT|WAREHOUSE|LOADING|WORKSHOP|DEPOT|GARAGE|STORAGE/i.test(b.name),cabin=b.kind==='cabin';
  const mat=cabin?'wood':industrial||b.style==='industrial'?'metal':(b.style==='residential'||b.style==='historic')?'brick':b.style==='modern'?'glass':b.style==='civic'?'concrete':b.style==='shop'?'wall':hash(x,y,2)>.42?'brick':'wall';
  const pitched=cabin||b.style==='historic'||b.style==='residential'&&h<5.4;
  const top=pitched?h-Math.min(1.05,d*.26):h;
  this.shadow(x,y,w,d,h,.30);
  // Keep the shared Kenney catalogue for modern towers / explicitly chosen models.
  // Historic streets require real window rhythms, brick, doors and pitched roofs.
  if((b.assetId||b.style==='modern'&&h>=5.8)&&drawCommonBuilding(this.ctx,this.world.scene,b,this.t,this.p(x,y),this.materials))return;
  this.facade(b,'x',mat,top,industrial);this.facade(b,'y',mat,top,industrial);
  if(pitched){
   const left=this.p(x,y,top),right=this.p(x+w,y,top),ridge=this.p(x,y+d/2,h);
   this.plane(left,right,ridge,w,d/2,c=>this.material(c,'slate',0,0,w,d/2,.8,null,.19));
   const a=this.p(x,y+d/2,h),bb=this.p(x+w,y+d/2,h),v=this.p(x,y+d,top);
   this.plane(a,bb,v,w,d/2,c=>this.material(c,'slate',0,0,w,d/2,.8,null,.04));
   this.polygon([this.p(x+w,y,top),this.p(x+w,y+d/2,h),this.p(x+w,y+d,top)],'rgba(90,83,78,.95)');
   this.line(this.p(x,y+d/2,h+.015),this.p(x+w,y+d/2,h+.015),'#a6a39a',1.1);
   if(w>2.2&&d>2.2)this.box(x+w*.68,y+d*.49,.29,.30,h-.06,.43,'brick','wall');
   // Gutter and eaves keep the roof tied to the facade.
   this.line(this.p(x,y+d,top),this.p(x+w,y+d,top),'#494a43',2);
  }else{
   this.groundMaterial(x,y,w,d,industrial?'metal':'roof',industrial?2.1:1.55,null,.08,h);
   // Tagkant og materiale af mørkt tagpap med realistiske samlinger.
   const edge=.095;
   this.groundMaterial(x,y,w,edge,'wall',.8,null,.05,h+.017);
   this.groundMaterial(x,y+d-edge,w,edge,'wall',.8,null,.11,h+.017);
   this.groundMaterial(x,y,edge,d,'wall',.8,null,.05,h+.017);
   this.groundMaterial(x+w-edge,y,edge,d,'wall',.8,null,.12,h+.017);
   for(let i=.72;i<w-.2;i+=.78)this.groundLineRoof(x+i,y+.14,x+i,y+d-.14,h+.008,'rgba(20,25,26,.36)');
   if(w>1.6&&d>1.6){
    const ux=x+.35+hash(x,y,5)*Math.max(0,w-1.2),uy=y+.38+hash(y,x,6)*Math.max(0,d-1.1);
    this.groundColor(ux+.10,uy+.08,.68,.60,'rgba(0,0,0,.30)',h+.018);this.box(ux,uy,.60,.48,h,.20,'metal','wall');
    for(let i=0;i<5;i++)this.groundLineRoof(ux+.09,uy+.08+i*.065,ux+.49,uy+.08+i*.065,h+.205,'rgba(20,29,30,.65)');
    if(w>3&&d>2){this.box(x+w-.84,y+.42,.48,.42,h,.12,'metal','glass');}
   }
   this.line(this.p(x,y+d,h),this.p(x+w,y+d,h),'rgba(222,224,212,.65)',1.1);
   this.line(this.p(x+w,y,h),this.p(x+w,y+d,h),'rgba(212,217,206,.36)',1.1);
  }
 }
 groundLineRoof(x,y,x2,y2,z,color){this.line(this.p(x,y,z),this.p(x2,y2,z),color,Math.max(.55,this.t*.022))}
 /** Lampe med fod, metalmast og arm – kun udenfor det gangbare kort. */
 streetlight(x,y){
  this.groundOval(x,y,.10,.10,'#555b55');
  this.line(this.p(x,y),this.p(x,y,2.85),'#3c4748',2.6);
  this.line(this.p(x,y,2.85),this.p(x+.28,y,2.85),'#626b69',2);
  this.box(x+.15,y-.06,.29,.12,2.78,.09,'metal','wall');
  this.groundColor(x+.19,y-.035,.20,.07,'#e1ddc2',2.88);
 }
 /** Brug atlas-props inden for deres logiske fodaftryk. */
 sprite(index,x,y,width,height,baseOffset=0,mirror=false){
  const c=this.ctx,img=this.props[index],p=this.p(x,y);if(!img)return false;
  const scale=Math.min(width*this.t/img.width,height*this.t/img.height),iw=img.width*scale,ih=img.height*scale;
  c.save();c.translate(p.x,p.y+baseOffset*this.t);if(mirror)c.scale(-1,1);
  c.drawImage(img,-iw/2,-ih,iw,ih);c.restore();return true;
 }
 tree(b,x,y){
  const variant=this.cityKind==='woodland'?(hash(x,y,7)>.49?4:5):3;
  this.groundOval(x+.20,y+.16,.63,.54,'rgba(12,20,15,.36)');
  if(this.sprite(variant,x,y,1.72,2.04,.045,hash(x,y,9)>.5))return;
  // Fallback: uregelmæssig løvkrone, ikke den tidligere grønne cirkel.
  const p=this.p(x,y),c=this.ctx;c.strokeStyle='#51493b';c.lineWidth=this.t*.08;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x,p.y-this.t*1.05);c.stroke();
  for(let i=0;i<46;i++){const a=hash(x+i,y,1)*Math.PI*2,r=hash(x,y+i,7)*this.t*.51;const xx=p.x+Math.cos(a)*r,yy=p.y-this.t*1.05+Math.sin(a)*r*.72;const color=['#405844','#56724d','#748b61','#37513e'][Math.floor(hash(i,x,y)*4)];c.fillStyle=color;c.beginPath();c.ellipse(xx,yy,this.t*.22,this.t*.18,0,0,Math.PI*2);c.fill()}
 }
 /** Jordskyggen ligger under hjulene, og sprite følger båsen langs x/y-aksen. */
 car(index,x,y,mirror=false,profile=null){
  const kind=index===2?'van':index===0?'police':'vehicle',p=profile||vehicleProfile({kind,w:2,d:1,axis:mirror?'y':'x'});
  const flip=p.axis==='y',w=flip?p.width:p.length,d=flip?p.length:p.width;
  this.groundPlane(x-w/2,y-d/2,w,d,ctx=>{
   ctx.fillStyle='rgba(12,17,19,.40)';ctx.beginPath();ctx.roundRect(.02,.015,w-.04,d-.03,.22);ctx.fill();
  });
  const variant=index===1&&p.atlas>=0?this.passengerProps[p.atlas]:null;
  const image=variant||this.props[index],c=this.ctx,pt=this.p(x,y);
  if(image){
   const q=vehicleTransform(index===1&&p.atlas>=0&&!variant?vehicleProfile({kind:'vehicle',w:2,d:1,axis:p.axis}):p,this.t,image.vehicleCrop);
   c.save();c.translate(pt.x,pt.y);if(flip)c.scale(-1,1);
   c.transform(1,q.shear,0,1,0,0);
   c.drawImage(image,-q.ax*q.sx,-q.ay*q.sy,image.width*q.sx,image.height*q.sy);c.restore();return;
  }
  this.box(x-w/2,y-d/2,w,d,0,.5,'metal','glass');
 }
 cover(x,y){
  // Identisk cover-geometri: x+.08 til x+.34, y+.12 til y+.87.
  this.shadow(x+.08,y+.12,.26,.75,.53,.24);
  this.box(x+.08,y+.12,.26,.75,0,.53,'wall','concrete');
  this.groundColor(x+.10,y+.16,.22,.10,'#c6af71',.535);
  this.groundColor(x+.10,y+.68,.22,.10,'#c6af71',.535);
 }
 /** Fabriksobjekter, vægge og containere beholder deres faktiske blokerede areal. */
 obstacle(b){
  const {x,y,w,d,h,kind}=b;
  if(kind==='response-truck')return; // animér separat i MissionScene
  if(kind==='vehicle'||kind==='van'){const v=vehiclePlacement(this.layout,b);this.car(kind==='van'?2:1,v.x,v.y,v.axis==='y',v.profile);return}
  if(kind==='public-bench'||kind==='reading-table'){
   const seat=kind==='public-bench';
   for(const a of [.13,w-.24])for(const q of [.19,d-.28])this.box(x+a,y+q,.09,.09,0,seat?.46:.73,'metal','metal');
   this.box(x+.07,y+.17,w-.14,d-.34,seat?.43:.69,.12,'wood','wood');
   if(seat)this.box(x+.07,y+d-.28,w-.14,.13,.55,.44,'wood','wood');
   else{
    for(let i=.28;i<w-.18;i+=.72){
     this.box(x+i,y+.30,.25,.23,.82,.055,'wall','wall');
     this.groundColor(x+i+.03,y+.32,.19,.16,'#e1ddc2',.88);
    }
    for(let i=.20;i<w-.25;i+=.85){
     this.box(x+i,y+.02,.34,.23,0,.36,'metal','wood');
     this.box(x+i,y+.02,.34,.065,.37,.31,'wood','wood');
     this.box(x+i,y+d-.25,.34,.23,0,.36,'metal','wood');
     this.box(x+i,y+d-.08,.34,.065,.37,.31,'wood','wood');
    }
   }
   return;
  }
  if(kind==='archive-shelf'){
   this.box(x+.05,y+.08,w-.1,d-.16,0,1.65,'wood','wood');
   // Binders and file boxes in muted paper colors, distinct from grocery shelves.
   for(let z=.26;z<1.6;z+=.4)for(let i=.12;i<w-.25;i+=.21){
    const color=['#a5a08a','#737e79','#b0a18a','#797c70'][Math.floor(hash(x+i,y,z)*4)];
    this.polygon([this.p(x+i,y+d-.06,z),this.p(x+i+.15,y+d-.06,z),this.p(x+i+.15,y+d-.06,z+.26),this.p(x+i,y+d-.06,z+.26)],color,'#554f42',.6);
   }
   return;
  }
  if(kind==='interior-wall'||kind==='glass-wall'){
   const narrowX=w===1,narrowY=d===1,xx=x+(narrowX?.37:0),yy=y+(narrowY?.37:0),ww=narrowX?.26:w,dd=narrowY?.26:d;
   const external=this.layout.incident&&(x===this.layout.incident.x||y===this.layout.incident.y||x+w===this.layout.incident.x+this.layout.incident.w||y+d===this.layout.incident.y+this.layout.incident.d);
   const rear=external&&(x===this.layout.incident.x||y===this.layout.incident.y);
   const lower=kind==='glass-wall'?.42:rear?1.18:.86;
   this.box(xx,yy,ww,dd,0,lower,external?'brick':'wall','concrete','rgba(222,221,202,.13)');
   // Cutaway surface: visible structural thickness, painted skirting and window mullions.
   const a=this.p(xx,yy+dd,lower),z=this.p(xx+ww,yy+dd,lower);
   this.line(a,z,'#ddd9c8',1.2);
   if(kind==='glass-wall'){
    const height=rear?2.36:1.55,at=this.p(xx,yy+dd,height),zt=this.p(xx+ww,yy+dd,height);
    const b0=this.p(xx+ww,yy,lower),bt=this.p(xx+ww,yy,height);
    this.polygon([a,z,zt,at],'rgba(125,170,182,.18)','rgba(112,139,145,.65)',1);
    this.polygon([b0,z,zt,bt],'rgba(91,140,151,.14)','rgba(104,129,135,.62)',1);
    if(ww>dd)for(let i=.1;i<ww;i+=.8)this.line(this.p(xx+i,yy+dd,lower),this.p(xx+i,yy+dd,height),'#768a8b',1.3);
    else for(let i=.1;i<dd;i+=.8)this.line(this.p(xx+ww,yy+i,lower),this.p(xx+ww,yy+i,height),'#768a8b',1.3);
   }else if(rear){
    // Full-height hints on back walls, not a transparent box around every room.
    const height=2.38;
    this.line(this.p(xx,yy+dd,height),this.p(xx+ww,yy+dd,height),'rgba(159,157,144,.55)',1.2);
    this.line(this.p(xx+ww,yy,height),this.p(xx+ww,yy+dd,height),'rgba(159,157,144,.55)',1.2);
    const span=narrowX?dd:ww;
    for(let i=.55;i<span-.3;i+=1.55){
     const u=narrowX?{x:xx+ww,y:yy+i}:{x:xx+i,y:yy+dd},v=narrowX?{x:u.x,y:u.y+.76}:{x:u.x+.76,y:u.y};
     this.polygon([this.p(u.x,u.y,1.42),this.p(v.x,v.y,1.42),this.p(v.x,v.y,2.14),this.p(u.x,u.y,2.14)],'rgba(123,158,168,.32)','rgba(91,111,113,.65)',1);
    }
   }
   return
  }
  const location={produce:0,shelf:1,checkout:2,cafe:3,workbench:4,pallet:5,forklift:6,dumpster:7,planter:8,reception:9,waiting:10,van:11}[kind];
  if(location!==undefined){
   const img=this.locationProps[location],p=this.p(x+w*.5,y+d*.5);
   this.groundOval(x+w*.5,y+d*.5,w*.55,d*.55,'rgba(18,27,25,.18)');
   if(img){const width=(w+d)*this.t*.93,height=this.t*(kind==='shelf'||kind==='produce'||kind==='forklift'?2.15:1.75),scale=Math.min(width/img.width,height/img.height);
    this.ctx.drawImage(img,p.x-img.width*scale/2,p.y-img.height*scale+this.t*.32,img.width*scale,img.height*scale);return}
   this.box(x,y,w,d,0,h,'wood','metal');return;
  }
  const furniture={teller:1,desk:2,vault:3,hedge:4,bench:5}[kind];
  if(furniture!==undefined){
   const img=this.operationProps[furniture],p=this.p(x+w*.5,y+d*.5);
   if(img){const scale=Math.min((w+d-.07)*this.t/img.width,(kind==='teller'?2.15:1.55)*this.t/img.height);
    this.ctx.drawImage(img,p.x-img.width*scale/2,p.y-img.height*scale+this.t*.18,img.width*scale,img.height*scale);return}
   this.box(x,y,w,d,0,h,'wood','metal');return;
  }
  if(kind==='tree'){if(this.layout.roads){this.groundMaterial(x+.04,y+.04,.92,.92,'cobble',.6,null,.08);this.groundMaterial(x+.17,y+.17,.66,.66,'grass',.6,null,.13)}this.tree(b,x+.5,y+.5);return}
  if(kind==='warehouse'||kind==='cabin'||!kind){this.building(b);return}
  this.shadow(x,y,w,d,h,.28);
  if(kind==='container'){
   this.box(x,y,w,d,0,h,'metal','metal','rgba('+((b.color>>16)&255)+','+((b.color>>8)&255)+','+(b.color&255)+',.48)');
   for(let i=.11;i<w;i+=.16){this.line(this.p(x+i,y+d,.05),this.p(x+i,y+d,h-.04),'rgba(23,32,31,.54)',.75)}
   for(let i=.12;i<d;i+=.16)this.line(this.p(x+w,y+i,.04),this.p(x+w,y+i,h-.04),'rgba(23,30,29,.54)',.75);
   for(let i=0;i<3;i++)this.groundLineRoof(x+.12,y+(i+.5)*d/3,x+w-.12,y+(i+.5)*d/3,h+.014,'rgba(17,26,26,.44)');
   this.line(this.p(x+w,y+d,0),this.p(x+w,y+d,h),'#b2b0a1',1.1);
  }else if(kind==='wall'){
   this.box(x,y,w,d,0,h,'brick','wall',null);
   this.groundMaterial(x+.06,y+.06,w-.12,d-.12,'concrete',.8,null,.15,h+.01);
  }else if(kind==='machine'){
   this.box(x,y,w,d,0,h,'metal','metal','rgba(51,80,74,.25)');
   this.box(x+.2,y+.22,w-.4,d*.42,h,.30,'metal','wall');
   for(let i=.30;i<w-.35;i+=.50)this.groundColor(x+i,y+d*.63,.19,.24,'#333f40',h+.009);
   this.groundColor(x+.24,y+d-.18,w-.48,.08,'#b6a36c',h+.012);
   this.line(this.p(x+.12,y+d,h*.62),this.p(x+w-.12,y+d,h*.62),'#938a62',1.35);
  }
 }
 projectedVisible(x,y,w,d,h){
  const a=this.p(x,y),t=this.t,m=t*2;
  return a.x+w*t>-m&&a.x-d*t<this.canvas.width+m&&a.y+(w+d)*t*.48>-m&&a.y-h*t<this.canvas.height+m;
 }
 /** Dekorative elementer sorteres sammen med bygninger og cover. */
 draw(){
  const c=this.ctx,cw=this.canvas.width,ch=this.canvas.height;
  c.fillStyle='#17282a';c.fillRect(0,0,cw,ch);
  if(this.cityKind==='urban')this.cityGround();else this.terrainGround();
  for(const room of this.layout.rooms||[]){
   const tint=room.name==='Market hall'?'rgba(181,195,172,.35)':room.material==='wood'?'rgba(123,97,68,.10)':room.material==='factory'?'rgba(80,113,117,.13)':'rgba(198,215,211,.13)';
   this.groundMaterial(room.x,room.y,room.w,room.d,room.material,room.material==='wood'?.85:.52,tint,.035);
   this.groundColor(room.x,room.y,room.w,.055,'rgba(235,236,218,.50)');
   this.groundColor(room.x,room.y,.055,room.d,'rgba(235,236,218,.50)');
   if(room.material==='concrete'||room.material==='cobble')for(let i=1;i<room.w;i++)this.groundLine(room.x+i,room.y,room.x+i,room.y+room.d,'rgba(51,70,69,.15)',.012);
   if(room.material==='wood'&&room.w>=4&&room.d>=4){
    this.groundColor(room.x+.22,room.y+.22,room.w-.44,.035,'rgba(57,42,30,.45)');
    this.groundColor(room.x+.22,room.y+.22,.035,room.d-.44,'rgba(57,42,30,.45)');
   }
   const p=this.p(room.x+room.w*.5,room.y+room.d-.38);c.save();c.font='600 '+Math.max(10,this.t*.33)+'px Arial';c.fillStyle='rgba(19,28,29,.84)';c.textAlign='center';c.strokeStyle='rgba(218,215,198,.63)';c.lineWidth=2;c.strokeText(room.name.toUpperCase(),p.x,p.y);c.fillText(room.name.toUpperCase(),p.x,p.y);c.restore();
  }
  for(const door of this.layout.entrances||[]){
   this.groundColor(door.x,door.y,1,1,'#8e9d99');
   this.groundColor(door.x+.11,door.y+.12,.78,.08,'#dce4df');
   this.groundColor(door.x+.11,door.y+.79,.78,.08,'#dce4df');
  }
  const items=this.buildings.map(b=>({depth:b.x+b.y+b.w+b.d,draw:()=>this.obstacle(b)}));
  // Nabokvarterer placeres i de afgrænsede byggegrunde.
  if(this.district){
   for(const b of this.district.buildings)if(this.projectedVisible(b.x,b.y,b.w,b.d,b.h))items.push({depth:b.x+b.y+b.w+b.d,draw:()=>this.building(b)});
   for(const t of this.district.trees)if(this.projectedVisible(t.x-.8,t.y-.8,1.6,1.6,3))items.push({depth:t.x+t.y,draw:()=>this.tree(null,t.x,t.y)});
   for(const l of this.district.streetlights)if(this.projectedVisible(l.x-.2,l.y-.2,.4,.4,3))items.push({depth:l.x+l.y,draw:()=>this.streetlight(l.x,l.y)});
  }

  if(this.cityKind==='urban'&&this.world.mode!=='mission'){
   const trees=[[3.5,3.45],[6.4,7.7],[7.6,8.35],[3.3,8.75],[8.65,12.5],[11.3,5.9],[1.3,4.2]],cars=[[4.4,8.4,0],[7.2,4.3,1],[9.3,8.4,0],[6.7,10.6,1]];
   for(let dx=0;dx<this.n;dx+=13)for(let dy=0;dy<this.n;dy+=13){
    for(const [a,b] of dx||dy?[[5.3,3.8],[7.6,6.8],[11.3,6.5],[5.3,10.8]]:trees){const x=dx+a,y=dy+b;if(this.walkable(Math.floor(x),Math.floor(y),this.layout))items.push({depth:x+y+.2,draw:()=>this.tree(null,x,y)})}
    for(const [a,b,type] of dx||dy?[[5.8,2.4,1],[2.5,6.6,2],[10.5,6.5,1]]:cars){const x=dx+a,y=dy+b;if(this.walkable(Math.floor(x),Math.floor(y),this.layout))items.push({depth:x+y+.2,draw:()=>this.car(type,x,y,hash(x,y,3)>.5)})}
   }
  }
  
  if(this.cityKind==='dock')for(const y of [6,17,31])items.push({depth:24+y,draw:()=>{
   const x=22,b=this.p(x+.25,y+.15,3.9),a=this.p(x+.25,y+.15);this.line(a,b,'#585a4c',this.t*.12);
   this.line(this.p(x+.25,y+.15,3.9),this.p(x+3.25,y+.15,4.2),'#a69762',this.t*.10);
   this.line(this.p(x+3.22,y+.15,4.2),this.p(x+3.22,y+.15,2.23),'#c4c6bc',1.2);
  }});
  items.sort((a,b)=>a.depth-b.depth).forEach(i=>i.draw());
  return this.canvas;
 }
}
