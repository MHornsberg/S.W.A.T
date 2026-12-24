/**
 * REALISTISKE SPILFIGURER – tekstur-atlas og animation.
 * Hver frame er et udsnit af originalt artwork, ikke en ny billedfil.
 * Gangcyklus styres af tilbagelagt afstand, IKKE en fast animation under planlægning.
 * Phaser viser sprites med fødderne forankret på det isometriske spilfelt.
 */
export const FRONT_KEY='tc-persons-front';
export const BACK_KEY='tc-persons-back';
// [x, y, bredde, højde] – kontrollerede udsnit omkring figurens silhuet.
// 4 rækker: mandlig betjent, kvindelig betjent, mistænkt, civil.
export const FRONT_FRAMES=[
  [[121,6,126,307],[400,15,162,297],[694,17,162,295],[1005,65,144,247]],
  [[130,319,119,308],[404,326,160,302],[702,330,153,299],[1006,377,140,250]],
  [[115,634,128,305],[398,638,174,298],[687,641,174,297],[1000,683,154,252]],
  [[116,948,120,308],[407,952,145,307],[687,953,173,304],[984,1006,172,245]]
];
export const BACK_FRAMES=[
  [[127,6,121,309],[400,11,161,304],[691,12,177,296],[1002,65,149,236]],
  [[130,315,118,311],[402,315,163,313],[696,326,173,297],[1007,374,143,239]],
  [[115,632,122,309],[402,633,150,311],[695,636,169,307],[997,681,155,245]],
  [[126,947,111,306],[398,951,162,304],[683,950,186,304],[987,1003,165,242]]
];

/** Fordel den oprindelige femmandsstyrke på tre mænd og to kvinder. */
export function characterRow(type,id){
  return type==='officer'?([2,4].includes((id-1)%5+1)?1:0):type==='enemy'?2:3;
}
export function frameName(row,col){return 'person-'+row+'-'+col}

/** Registrér atlasudsnit med Phaser; ingen teksturer for skjulte figurer tegnes. */
export function registerCharacterFrames(scene){
  for(const [key,rows] of [[FRONT_KEY,FRONT_FRAMES],[BACK_KEY,BACK_FRAMES]]){
    if(!scene.textures.exists(key))continue;
    const texture=scene.textures.get(key);
    rows.forEach((cols,row)=>cols.forEach(([x,y,w,h],col)=>{
      const name=frameName(row,col);
      if(!texture.has(name))texture.add(name,0,x,y,w,h);
    }));
  }
}

/**
 * Vælg frame for en karakter: to skridt med passager gennem neutral pose.
 * 1.22 felter pr. fuld cyklus. Faktisk afstand afgør fase, så sprint løber hurtigere.
 * Retning er projektionen af simulationens facing på skærmen.
 */
export function spritePose({type,id,facing=0,moving=false,walked=0,time=0,crouched=false,surrendered=false,arrested=false,down=false,shooting=false}){
  const row=characterRow(type,id),angle=Number.isFinite(facing)?facing:0;
  const dx=Math.cos(angle)-Math.sin(angle),dy=(Math.cos(angle)+Math.sin(angle))*.48;
  const rear=dy<-.12,flip=dx<0,cycle=((walked/1.22)%1+1)%1;
  let key=rear?BACK_KEY:FRONT_KEY,col=0;
  if(surrendered||arrested){key=BACK_KEY;col=arrested?3:2}
  else if(crouched){col=3}
  // Rear suspect has a single walking pose; the alternate contact is a pass pose.
  else if(moving){col=[1,0,2,0][Math.floor(cycle*4)];if(type==='enemy'&&rear&&col===2)col=1}
  const bob=moving?-1.35*Math.abs(Math.sin(cycle*Math.PI*4)):Math.sin(time*2.7+id*1.1)*.28;
  return {key,frame:frameName(row,col),flip,rotation:down?(flip?-Math.PI/2:Math.PI/2):moving?Math.sin(cycle*Math.PI*2)*.038:0,bob:down?0:bob,recoil:shooting?1.1:0};
}
