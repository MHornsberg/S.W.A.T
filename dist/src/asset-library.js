/** FÆLLES ASSETBIBLIOTEK
 * Alle kommercielle bybygninger i alle scenarier bruger samme katalog.
 * Katalogets model-ID, målestok, palet og lysretning er adskilt fra gameplay.
 * En scenarie-designer kan sætte assetId på en bygning for at genbruge en præcis model.
 * Fabrikshaller, skure og hytter har stadig egne formålstilpassede materialer.
 */
export const CITY_KEY='kenney-city-meshes';
export const PARTICLE_KEYS=['flash00','flash03','whitePuff00','whitePuff03'];
export function preloadCommonAssets(scene){
 if(!scene.cache.json.exists(CITY_KEY))scene.load.json(CITY_KEY,'./assets/kenney/city-meshes.json');
 for(const key of PARTICLE_KEYS)if(!scene.textures.exists(key))scene.load.image(key,'./assets/kenney/'+key+'.png');
}
export function chooseBuildingAsset(b){
 if(b.kind==='warehouse'||b.kind==='cabin'||b.style==='industrial')return null;
 if(/FREIGHT|WAREHOUSE|LOADING|WORKSHOP|DEPOT|GARAGE|STORAGE/i.test(b.name||'')&&!/OFFICE/i.test(b.name||'')&&b.style!=='shop')return null;
 if(b.assetId)return b.assetId;
 const aspect=Math.max(b.w/b.d,b.d/b.w),slender=b.h/Math.sqrt(b.w*b.d);
 if(slender>1.55)return 'building-skyscraper-'+(b.style==='modern'?(slender>2.6?'d':slender>2?'b':'e'):'a');
 if(slender>1.05)return 'building-'+(b.style==='modern'?'m':'l');
 if(aspect>1.55)return 'building-'+(slender>.72?'j':'k');
 if(b.style==='historic')return 'building-'+(slender>.72?'h':'c');
 if(b.style==='residential')return 'building-'+(slender>.72?'a':'b');
 if(b.style==='modern')return 'building-'+(slender>.68?'g':'e');
 if(b.style==='civic')return 'building-'+(slender>.72?'i':'n');
 if(b.style==='shop')return 'building-e';
 return 'building-'+(slender>.75?'f':'d');
}
const clamp=v=>Math.max(0,Math.min(255,v));
/** Software-renderer: projektion og dybdebuffer svarer præcist til kortets
 * world.project(). Det er kun et statisk sprite, ikke en ny 3D-spilmotor.
 * Returnerer rå RGBA-pixels, så renderingen også kan enhedstestes i Node.
 */
export function rasterBuilding(mesh,w,d,h,t,materials=null){
 const left=Math.floor(-d*t)-2,top=Math.floor(-h*t*.56)-2;
 const width=Math.ceil(w*t)-left+3,height=Math.ceil((w+d)*t*.48)-top+3;
 const rgba=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height);depth.fill(-Infinity);
 const vertices=[];
 for(let i=0;i<mesh.vertices.length;i+=3){
  const x=mesh.vertices[i]*w,y=mesh.vertices[i+1]*d,z=mesh.vertices[i+2]*h;
  vertices.push({x,y,z,sx:(x-y)*t-left,sy:((x+y)*.48-z*.56)*t-top,dep:x+y+z*12/7});
 }
 for(let i=0;i<mesh.faces.length;i+=4){
  const a=vertices[mesh.faces[i]],b=vertices[mesh.faces[i+1]],c=vertices[mesh.faces[i+2]],rgb=mesh.colors[mesh.faces[i+3]];
  const area=(b.sx-a.sx)*(c.sy-a.sy)-(b.sy-a.sy)*(c.sx-a.sx);
  if(Math.abs(area)<1e-7)continue;
  const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z;
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  const norm=Math.hypot(nx,ny,nz)||1;
  if(nx+ny+nz*12/7<0){nx=-nx;ny=-ny;nz=-nz}
  const illumination=.56+.40*Math.max(0,(nx*.35+ny*.55+nz*.76)/norm);
  const gray=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114;
  // Dæmp Kenneys stærke farver til en fælles, kølig bypalet.
  const col=rgb.map((v,k)=>clamp((v*.46+gray*.54)*illumination+[3,4,1][k]));
  // Genbrug miljøets materialer på de faktiske 3D-flader, i faste verdensmål.
  const matName=nz/norm>.78?'roof':rgb[2]-rgb[0]>42?'glass':rgb[0]-rgb[2]>22?'brick':gray<115?'metal':'concrete';
  const mat=materials?.[matName],vertical=Math.abs(nz/norm)<.78;
  const axis=Math.abs(nx)>Math.abs(ny)?'y':'x';
  const x0=Math.max(0,Math.floor(Math.min(a.sx,b.sx,c.sx))),x1=Math.min(width-1,Math.ceil(Math.max(a.sx,b.sx,c.sx)));
  const y0=Math.max(0,Math.floor(Math.min(a.sy,b.sy,c.sy))),y1=Math.min(height-1,Math.ceil(Math.max(a.sy,b.sy,c.sy)));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const dx=x+.5-a.sx,dy=y+.5-a.sy;
   const u=(dx*(c.sy-a.sy)-dy*(c.sx-a.sx))/area,v=((b.sx-a.sx)*dy-(b.sy-a.sy)*dx)/area;
   if(u<-.00001||v<-.00001||u+v>1.00001)continue;
   const z=a.dep+u*(b.dep-a.dep)+v*(c.dep-a.dep),idx=y*width+x;
   if(z<=depth[idx])continue;depth[idx]=z;
   const j=idx*4,grain=((Math.imul(x+23,73856093)^Math.imul(y+71,19349663))&15)-7;
   let tone=0;
   if(mat){
    const p0=vertical?axis:'x',p1=vertical?'z':'y';
    const pu=a[p0]+u*(b[p0]-a[p0])+v*(c[p0]-a[p0]),pv=a[p1]+u*(b[p1]-a[p1])+v*(c[p1]-a[p1]);
    const tx=Math.floor(pu*76)%mat.width,ty=Math.floor(pv*76)%mat.height;
    tone=(mat.data[(ty*mat.width+tx)*4]-mat.mean)*(matName==='glass'?.24:.57);
   }
   rgba[j]=col[0]+grain+tone;rgba[j+1]=col[1]+grain+tone;rgba[j+2]=col[2]+grain+tone;rgba[j+3]=255;
  }
 }
 return {width,height,left,top,rgba};
}
const cache=new Map();
const surfaceCache=new WeakMap();
function textureSamples(surfaces){
 if(!surfaces)return null;
 const result={};
 for(const name of ['roof','glass','brick','metal','concrete']){
  const canvas=surfaces[name];if(!canvas)continue;
  if(!surfaceCache.has(canvas)){
   const img=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
   let sum=0;for(let i=0;i<img.data.length;i+=4)sum+=img.data[i];
   surfaceCache.set(canvas,{data:img.data,width:img.width,height:img.height,mean:sum/(img.width*img.height)});
  }
  result[name]=surfaceCache.get(canvas);
 }
 return result;
}
/** Genbrug rasteriserede bygninger på tværs af missioner, uden DOM-arbejde pr. frame. */
export function drawCommonBuilding(ctx,scene,b,t,origin,materials){
 const id=chooseBuildingAsset(b),mesh=id&&scene.cache.json.get(CITY_KEY)?.[id];
 if(!mesh)return false;
 const key=[id,b.w,b.d,b.h,t].join(':');
 let sprite=cache.get(key);
 if(!sprite){
  const p=rasterBuilding(mesh,b.w,b.d,b.h,t,textureSamples(materials)),canvas=document.createElement('canvas');
  canvas.width=p.width;canvas.height=p.height;
  canvas.getContext('2d').putImageData(new ImageData(p.rgba,p.width,p.height),0,0);
  sprite={canvas,left:p.left,top:p.top};cache.set(key,sprite);
  if(cache.size>72)cache.delete(cache.keys().next().value);
 }
 ctx.drawImage(sprite.canvas,origin.x+sprite.left,origin.y+sprite.top);
 return true;
}
