/**
 * FIGURANIMATIONER – originale, proceduretegnede taktiske figurer.
 * Spilkoordinaterne ændres aldrig her. Ben, arme, hoved og kropsholdning
 * animeres uafhængigt af simulationen; idle kan køre under planlægning.
 * Ingen eksterne sprites eller teksturer er nødvendige.
 */
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

/** Beregn en kropspose ud fra retning, gang, sprint og tilstand. Testbar uden Phaser. */
export function characterPose({facing=0,moving=false,time=0,id=0,sprint=false,crouched=false,surrendered=false,arrested=false,shooting=false}){
  const angle=Number.isFinite(facing)?facing:0;
  const dx=Math.cos(angle)-Math.sin(angle),dy=(Math.cos(angle)+Math.sin(angle))*.48;
  const length=Math.hypot(dx,dy)||1;
  const stride=moving?Math.sin(time*(sprint?17:12)+id*1.7)*(sprint?6:4):0;
  const idle=Math.sin(time*2.35+id*1.3)*.65;
  const low=crouched||arrested?8:0;
  return {dirX:dx/length,dirY:dy/length,side:dx>=0?1:-1,back:dy<-.25,stride,bodyBob:(moving?Math.abs(stride)*.35:idle)+low,
    crouched,arrested,surrendered,recoil:shooting?2:0};
}
function limb(g,a,b,width,color,outline=0x10191d){
  g.lineStyle(width+2,outline,.96).lineBetween(a.x,a.y,b.x,b.y);
  g.lineStyle(width,color,1).lineBetween(a.x,a.y,b.x,b.y);
  g.fillStyle(color).fillCircle(b.x,b.y,width*.48);
}

/** Tegn en figur med anatomiske led og retningsbestemt pose. */
export function drawCharacter(g,style,pose){
  const {officer,enemy,color,skin=0xc39c7c,weapon,armor,camouflage}=style;
  const {dirX,dirY,side,stride,bodyBob,crouched,surrendered,arrested,back,recoil}=pose;
  const torsoY=-24+bodyBob,hipY=-13+bodyBob,headY=-35+bodyBob;
  const pants=officer?0x273b4d:enemy?0x414347:0x585653;
  const jacket=officer?0x485b69:enemy?0x76635d:0x8e7947;
  const shoulders=torsoY-5;
  // Benene overlapper forskelligt efter gangretning; fødderne løftes i skiftende fase.
  for(const leg of [-1,1]){
    const hip={x:leg*4.2,y:hipY};
    const knee={x:leg*5+dirX*stride*leg*.44,y:hipY+7+(crouched?3:0)};
    const foot={x:leg*5+dirX*stride*leg*.85,y:1+dirY*stride*leg*.48-Math.max(0,stride*leg)*.25};
    limb(g,hip,knee,5.2,pants);limb(g,knee,foot,4.6,pants);
    g.fillStyle(0x141d23).fillRoundedRect(foot.x-3.5,foot.y-1,8,4,1.5);
    if(officer)g.fillStyle(0x52636c,.95).fillRoundedRect(knee.x-2.8,knee.y-2.8,5.6,5.6,1.5);
  }
  // Torso, vest, skulderbeskyttelse, bælte og lommer.
  g.fillStyle(0x111b20).fillRoundedRect(-9,torsoY-7,18,19,5);
  g.fillStyle(jacket).fillRoundedRect(-8,torsoY-6,16,17,4);
  g.fillStyle(color).fillRoundedRect(-7,torsoY-5,14,12,3);
  if(officer){
    g.fillStyle(0x253846).fillRoundedRect(-6,torsoY-5,12,14,2);
    g.fillStyle(0x526775).fillRect(-6,torsoY-4,2,12).fillRect(4,torsoY-4,2,12);
    for(const x of [-4,0,4])g.fillStyle(0x3e525e).fillRoundedRect(x-1.6,torsoY+2,3.2,5,1);
    g.fillStyle(0xd0d5c6,.85).fillRect(-4,torsoY-3,8,2);
    if(back)g.fillStyle(0x18272c).fillRoundedRect(-5,torsoY-5,10,12,2);
    if(camouflage)g.fillStyle(0x788a75,.8).fillRect(-7,torsoY+2,4,3).fillRect(3,torsoY-2,4,3);
    if(armor)g.lineStyle(1,0x82979b,.85).strokeRoundedRect(-7,torsoY-5,14,13,2);
  }else if(enemy){g.fillStyle(0x443c3a).fillRect(-6,torsoY,12,8);g.fillStyle(0x8f8475,.8).fillRect(-6,torsoY-3,12,2)}
  g.fillStyle(0x171f23).fillRect(-7,torsoY+9,14,3);g.fillStyle(0x8a9693).fillRect(-1.5,torsoY+9,3,2);
  // Hænder følger armens led; overgivet figur har armene oppe.
  const handY=arrested?torsoY+5:surrendered?headY-3:torsoY+4;
  for(const arm of [-1,1]){
    const shoulder={x:arm*8,y:shoulders};
    const elbow={x:arm*11+dirX*stride*arm*.24,y:torsoY+1};
    const hand=surrendered?{x:arm*11,y:handY}:arrested?{x:arm*3,y:handY}:weapon?{x:side*(arm===side?12:5)-dirX*recoil,y:torsoY+dirY*3-1}:{x:arm*10+dirX*-stride*arm*.65,y:torsoY+7};
    limb(g,shoulder,elbow,4.6,jacket);limb(g,elbow,hand,4,jacket);
    g.fillStyle(officer?0x28353c:skin).fillCircle(hand.x,hand.y,2.7);
  }
  // Hovedet har hud, kæbe, synlig kind og hjelm/hår frem for en enkelt brik.
  g.fillStyle(0x302a26).fillEllipse(0,headY+1,12,15);
  g.fillStyle(skin).fillEllipse(side*.9,headY+2,9.5,11.5);
  if(officer){
    g.fillStyle(0x26373e).fillEllipse(0,headY-2,14,12);
    g.fillStyle(0x64737a).fillEllipse(-2,headY-4,8,3);
    g.fillStyle(0x1b2b34).fillRoundedRect(-7,headY,14,3.5,1.5);
    g.fillStyle(0x6d8d9c,.85).fillRoundedRect(side===1?0:-6,headY+.3,6,2.5,1);
  }else{
    g.fillStyle(enemy?0x3c3530:0x624b37).fillEllipse(-side*.5,headY-3,12,8);
    if(!back)g.fillStyle(0x362b26).fillCircle(side*2.9,headY+.8,.85);
  }
  // Fiktivt spil-udstyr orienteres efter figurens facing. Recoil er ren grafik.
  if(weapon&&!surrendered&&!arrested){
    const from={x:side*7-dirX*recoil,y:torsoY-1},length=weapon==='sentinel-precision'?17:weapon==='vector-carbine'||weapon==='aegis-elite'?14:10;
    const to={x:from.x+dirX*length,y:from.y+dirY*length};
    limb(g,from,to,4,weapon==='pacifier-pulse'?0x668b9f:0x27383f,0x10181b);
    g.fillStyle(0xa6b8bf).fillCircle(to.x,to.y,1.4);
  }
  // Lavere kropsholdning kan aflæses uden at gøre hele figuren flad.
  if(crouched&&!arrested)g.fillStyle(0x9bd6ab,.85).fillCircle(-9,torsoY-7,2);
}
