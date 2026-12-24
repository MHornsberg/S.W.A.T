/**
 * Køretøjsgrafik: koordinater målt i de originale atlas-celler (512 × 512).
 * Nærmeste for- og baghjuls kontaktpunkter kalibreres til kortets projektion.
 * Parkering og køretøj deler en visuel grundplan; simulationens grid bevares.
 */
const profiles={
 police:{rear:[107,304],front:[328,437],wheelbase:1.24,near:.32,length:2.08,width:.85},
 vehicle:{rear:[100,312],front:[305,445],wheelbase:1.24,near:.32,length:2.08,width:.85},
 van:{rear:[85,333],front:[314,466],wheelbase:1.36,near:.37,length:2.25,width:.99},
 'response-truck':{rear:[96,367],front:[299,461],wheelbase:1.35,near:.42,length:2.35,width:1.14,light:[279,152]}
};
// Original sedan + six unique silhouette sprites. The new atlas is 3 × 2.
export const PASSENGER_MODELS=Object.freeze(['sedan','hatchback','estate','suv','coupe','citycar','mpv']);
const passengerProfiles={
 sedan:{...profiles.vehicle,atlas:-1},
 hatchback:{rear:[70, 322],front:[305, 410],atlas:0,wheelbase:1.34,shapeScale:.92,near:.32,length:1.94,width:.85},
 estate:{rear:[74, 323],front:[309, 418],atlas:1,wheelbase:1.41,shapeScale:.92,near:.32,length:2.16,width:.89},
 suv:{rear:[73, 348],front:[313, 440],atlas:2,wheelbase:1.48,shapeScale:.92,near:.37,length:2.17,width:.98},
 coupe:{rear:[73, 323],front:[308, 414],atlas:3,wheelbase:1.38,shapeScale:.92,near:.32,length:2.04,width:.87},
 citycar:{rear:[61, 351],front:[285, 432],atlas:4,wheelbase:1.16,shapeScale:.92,near:.30,length:1.70,width:.77},
 mpv:{rear:[68, 347],front:[313, 441],atlas:5,wheelbase:1.45,shapeScale:.92,near:.35,length:2.15,width:.94}
};
// Assign parked cars by stable authored order, offset by location. An explicit
// model in a map wins; no randomization on redraw, on restart or campaign replay.
export function passengerModel(layout,b){
 if(PASSENGER_MODELS.includes(b.model))return b.model;
 const cars=(layout.buildings||[]).filter(v=>v.kind==='vehicle'&&v.name!=='Response vehicle');
 const index=cars.findIndex(v=>v.x===b.x&&v.y===b.y);
 const offset=({bank:1,market:5,depot:3,archive:0})[layout.key]??0;
 return PASSENGER_MODELS[(Math.max(0,index)+offset)%PASSENGER_MODELS.length];
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.d,b.y+b.d)-Math.max(a.y,b.y));
export const isVehicle=b=>['vehicle','van','response-truck'].includes(b.kind);
export function vehicleProfile(b){
 const kind=profiles[b.kind]?b.kind:'vehicle',model=kind==='vehicle'&&PASSENGER_MODELS.includes(b.model)?b.model:'sedan',p=kind==='vehicle'?passengerProfiles[model]:profiles[kind],axis=b.axis||(b.d>b.w?'y':'x');
 const factor=kind==='van'&&Math.max(b.w,b.d)>=3?1.18:1;
 return {...p,model:kind==='vehicle'?model:kind,axis,wheelbase:p.wheelbase*factor,length:p.length*factor,width:p.width};
}
/** Center and bay are derived from the same footprint and kept inside asphalt. */
export function vehiclePlacement(layout,b){
 const p=vehicleProfile(b.kind==='vehicle'?{...b,model:passengerModel(layout,b)}:b),axis=p.axis,match=(layout.parking||[]).flatMap(l=>(l.bays||[]).map(bay=>({l,bay,overlap:overlap(b,bay)}))).sort((a,b)=>b.overlap-a.overlap)[0];
 let x=b.x+b.w/2,y=b.y+b.d/2;
 if(!match?.overlap)return {x,y,axis,profile:p,bay:null,source:null};
 const {l,bay}=match,along=axis==='x';
 const w=Math.min(l.w,along?p.length+.45:p.width+.42),d=Math.min(l.d,along?p.width+.42:p.length+.45);
 x=clamp(x,l.x+w/2,l.x+l.w-w/2);y=clamp(y,l.y+d/2,l.y+l.d-d/2);
 // Keep the new marks within the original parking slot wherever possible.
 if(bay.w>=w)x=clamp(x,bay.x+w/2,bay.x+bay.w-w/2);
 if(bay.d>=d)y=clamp(y,bay.y+d/2,bay.y+bay.d-d/2);
 return {x,y,axis,profile:p,bay:{x:x-w/2,y:y-d/2,w,d,axis},source:bay};
}
export function parkingMarks(layout,lot){
 const occupied=layout.buildings.filter(isVehicle).map(b=>vehiclePlacement(layout,b)).filter(v=>v.source&&lot.bays.includes(v.source));
 return (lot.bays||[]).map(b=>{
  const v=occupied.find(v=>v.source===b);
  if(v)return v.bay;
  const axis=b.axis||'x',w=Math.min(b.w,axis==='x'?2.53:1.27),d=Math.min(b.d,axis==='x'?1.27:2.53);
  return {x:b.x+(b.w-w)/2,y:b.y+(b.d-d)/2,w,d,axis};
 });
}
/** Transform wheel contact coordinates into the world plane. No bottom-edge anchoring. */
export function vehicleTransform(profile,t,crop={x:0,y:0}){
 const {rear,front,near,wheelbase}=profile;
 const sx=t*wheelbase/(front[0]-rear[0]);
 // A mild vertical shear corrects the new atlas camera without stretching roofs.
 const sy=profile.shapeScale?sx*profile.shapeScale:t*.48*wheelbase/(front[1]-rear[1]);
 const shear=.48-(front[1]-rear[1])*sy/(t*wheelbase);
 const ax=(rear[0]+front[0])/2+near*t/sx-crop.x;
 const ay=(rear[1]+front[1])/2-near*t*(.48+shear)/sy-crop.y;
 return {sx,sy,ax,ay,shear};
}
