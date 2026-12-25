/** Centrale brugerindstillinger. Validation sikrer at gamle saves fortsat virker. */
export const DEFAULT_SETTINGS=Object.freeze({
  volume:55,muted:false,speech:true,motion:true,fog:true,vision:true,labels:true,healthBars:true,
  effects:true,autoFocus:true,cameraZoom:1.2,turnSpeed:1,difficulty:'normal',scenarioDifficulty:'normal'
});
export function normalizeSettings(raw={}){
  const n={...DEFAULT_SETTINGS};
  for(const key of ['muted','speech','motion','fog','vision','labels','healthBars','effects','autoFocus'])if(typeof raw?.[key]==='boolean')n[key]=raw[key];
  if(Number.isFinite(raw?.volume))n.volume=Math.max(0,Math.min(100,raw.volume));
  if([.8,1,1.2,1.4,1.6].includes(raw?.cameraZoom))n.cameraZoom=raw.cameraZoom;
  if([.75,1,1.25,1.5].includes(raw?.turnSpeed))n.turnSpeed=raw.turnSpeed;
  for(const key of ['difficulty','scenarioDifficulty'])if(typeof raw?.[key]==='string')n[key]=raw[key];
  return n;
}
