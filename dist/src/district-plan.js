/** Fælles byplan til omgivelserne. Scenariets egne bygninger, rum og
 * gameplay-geometri røres ikke. De ekstra nabokvarterer ligger UDEN FOR
 * det gangbare kort, men gaderne bindes sammen med eksisterende gader.
 * Indenfor kortet udfyldes kun underlaget (ingen usynlige forhindringer).
 */
export const intersects=(a,b,pad=0)=>a.x<b.x+b.w+pad&&a.x+a.w>b.x-pad&&a.y<b.y+b.d+pad&&a.y+a.d>b.y-pad;
const road=(x,y,w,d,axis)=>({x,y,w,d,axis});
const rect=(x,y,w,d,material)=>({x,y,w,d,material});
const building=(x,y,w,d,h,style,name)=>({x,y,w,d,h,style,name});
export function districtPlan(layout){
 const n=layout.size,edge=26,min=-edge,max=n+edge,roads=(layout.roads||[]).map(r=>{
  const a=r.axis==='x',s=a?r.x:r.y,len=a?r.w:r.d;
  const before=s===0?edge:0,after=s+len===n?edge:0;
  return a?{...r,x:r.x-before,w:r.w+before+after}:{...r,y:r.y-before,d:r.d+before+after};
 });
 // To sammenhængende omløbsgader uden for spilgrænsen.
 for(const k of [-12,n+9]){
  roads.push(road(min,k,max-min,3,'x'),road(k,min,3,max-min,'y'));
 }
 const blocks=[],buildings=[],trees=[],paths=[],streetlights=[],crosswalks=[];
 const play={x:0,y:0,w:n,d:n};
 const unique=a=>[...new Set(a)].sort((a,b)=>a-b);
 // Byggegrunde er mellem faktiske vejkanter. Ingen gader under huse.
 const xs=unique([min,max,0,n,...roads.filter(r=>r.axis==='y').flatMap(r=>[r.x,r.x+r.w])]);
 const ys=unique([min,max,0,n,...roads.filter(r=>r.axis==='x').flatMap(r=>[r.y,r.y+r.d])]);
 for(let xi=0;xi<xs.length-1;xi++)for(let yi=0;yi<ys.length-1;yi++){
  const b={x:xs[xi],y:ys[yi],w:xs[xi+1]-xs[xi],d:ys[yi+1]-ys[yi]};
  if(b.w<2.8||b.d<2.8||intersects(b,play)||roads.some(r=>intersects(b,r)))continue;
  // Begræns geometri til dét, der faktisk kan ses fra spilleområdet.
  if(b.x+b.w<-18||b.y+b.d<-18||b.x>n+18||b.y>n+18)continue;
  blocks.push(rect(b.x,b.y,b.w,b.d,'grass'));
  const horizontal=b.w>=b.d,L=horizontal?b.w:b.d,D=horizontal?b.d:b.w;
  const count=Math.max(1,Math.floor((L-1.6)/5.5));
  const width=Math.min(5.2,(L-1.35)/count-.45),depth=Math.min(6.1,D-1.7);
  const use=(xi+yi)%5,style=layout.key==='depot'&&use===0?'industrial':use===0?'modern':use===1?'shop':use===2?'residential':'historic';
  for(let i=0;i<count;i++){
   const a=.75+i*(L-1.35)/count,offset=.72;
   const x=b.x+(horizontal?a:offset),y=b.y+(horizontal?offset:a),w=horizontal?width:depth,d=horizontal?depth:width;
   if(w<1.6||d<1.6)continue;
   const h=style==='modern'?7.5:style==='industrial'?2.4:style==='shop'?2.8:4.1+(i%2)*1.3;
   buildings.push(building(x,y,w,d,h,style,style==='shop'?'LOCAL SHOPS':style==='modern'?'OFFICES':style==='industrial'?'WORKSHOP':'RESIDENCES'));
   paths.push(rect(x-.28,y-.28,w+.56,d+.56,'concrete'));
  }
  // Grønne gårde på bagsiden af rækkehusene og gangforløb.
  if(D>depth+2.8){
   const q=depth+1.25;
   paths.push(horizontal?rect(b.x+.5,b.y+q,b.w-1,.55,'cobble'):rect(b.x+q,b.y+.5,.55,b.d-1,'cobble'));
   for(let i=1.5;i<L-1;i+=3.8)trees.push(horizontal?{x:b.x+i,y:b.y+q+1.25}:{x:b.x+q+1.25,y:b.y+i});
  }
 }
 // Gadebelysning i den dekorative kant uden for kortet, aldrig på vejbanen.
 for(const r of roads){
  const len=r.axis==='x'?r.w:r.d;
  for(let i=1.6;i<len-1;i+=6.4){
   const x=r.axis==='x'?r.x+i:r.x-.28,y=r.axis==='x'?r.y-.28:r.y+i;
   const p={x:x-.12,y:y-.12,w:.24,d:.24};
   if(!intersects(p,play)&&!roads.some(o=>intersects(p,o))&&!buildings.some(o=>intersects(p,o)))streetlights.push({x,y});
  }
 }
 for(const a of roads.filter(r=>r.axis==='x'))for(const b of roads.filter(r=>r.axis==='y')){
  if(!intersects(a,b))continue;
  const p={x:b.x-.9,y:a.y,w:.7,d:a.d,axis:'y'};
  if(!intersects(p,play)&&p.x>=a.x&&p.x+p.w<=a.x+a.w)crosswalks.push(p);
 }
 return {roads,blocks,buildings,trees,paths,streetlights,crosswalks};
}
