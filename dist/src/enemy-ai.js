/**
 * FJENDENS AI – selvstændig, deterministisk spillelogik, ikke en model af
 * politiets eller virkelige personers adfærd.
 *
 * Hver fjende har en brain (tilstandsobjekt). AI læser kun faktisk synlige
 * kontakter, egne spilværdier og sidste observerede position; ingen omniscience.
 * State machine: patrol / alert / approach / wait / relocate / recover / search.
 */
import {insideIncident} from './operations.js';
import {isWalkable,findPath} from './world.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cell=p=>({x:Math.floor(p.x),y:Math.floor(p.y)});
const center=p=>({x:p.x+.5,y:p.y+.5});
const same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;
export const AI_LABELS={patrol:'Patrolling',alert:'Alert',approach:'Moving',wait:'Holding',relocate:'Repositioning',recover:'Recovering',search:'Searching'};

/** Opret individuel hukommelse, personlighed og beslutningshistorik. */
export function createEnemyBrain(id,intent='unsettled',priority=false){
  return {mode:'patrol',intent:priority?'defiant':intent,priority,storyChanges:0,personality:['cautious','restless','steady'][id%3],nextDecision:0,lastSeen:null,seenAt:-Infinity,targetId:null,destination:null,previous:null,history:['patrol'],recovered:false,changes:0};
}

/** Skift adfærd og log selve tilstandsskiftet (kan inspiceres i tests). */
function switchMode(brain,mode){
  if(brain.mode===mode)return;
  brain.mode=mode;brain.changes++;brain.history.push(mode);
  if(brain.history.length>12)brain.history.shift();
}

/** Vælg et nærliggende gangbart spilfelt. Gå ikke tilbage til forrige punkt. */
function waypoint(sim,e,brain,radius=2){
  const home=cell(e.home),here=cell(e),candidates=[];
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    const p={x:here.x+dx,y:here.y+dy};
    if(!dx&&!dy||same(p,brain.previous)||dist(p,home)>5||!insideIncident(sim.layout,p)||!isWalkable(p.x,p.y,sim.layout))continue;
    candidates.push(p);
  }
  while(candidates.length){
    const index=Math.floor(sim.random()*candidates.length),[p]=candidates.splice(index,1);
    const path=findPath(here,p,sim.layout);
    if(path.length&&path.length<=radius*3)return p;
  }
  return home;
}

/** Planlæg en ny rute til en valgt position i spillets grid. */
function goTo(sim,e,brain,p){
  brain.previous=cell(e);brain.destination={...p};sim.go(e,center(p));
}

/** Beslutningen afhænger af egen HP/resolve, personlighed, kontakt og sværhedsgrad. */
function chooseResponse(sim,e,brain,target){
  const profile=sim.mission.difficulty;
  const health=e.hp/e.maxHp;
  if((health<.46||e.resolve<27)&&!brain.recovered){
    brain.recovered=true;switchMode(brain,'recover');
    goTo(sim,e,brain,dist(e,e.home)>1.5?cell(e.home):waypoint(sim,e,brain,2));
    return;
  }
  const choices=dist(e,target)>3.1?['approach','wait','relocate']:['wait','relocate','approach'];
  // Profilen er fortællingens modstandervilje, ikke en fast rute eller en virkelig taktik.
  if(brain.intent==='anxious')choices.splice(0,3,'wait','relocate','approach');
  if(brain.intent==='guarded')choices.splice(0,3,'wait','approach','relocate');
  if(brain.intent==='defiant')choices.splice(0,3,'approach','wait','relocate');
  // Forskellige profiler vælger forskellige spilhandlinger, men bliver aldrig
  // låst til en fast gentagelse. Lavere grader foretrækker den enkle handling.
  let mode=choices[0];
  if(sim.random()<Math.min(.95,profile.variety*(brain.intent==='anxious'?.75:brain.intent==='guarded'?.85:brain.intent==='defiant'?.9:1))){
    const alternatives=choices.filter(m=>m!==brain.mode);
    mode=alternatives[Math.floor(sim.random()*alternatives.length)];
    if(brain.personality==='restless'&&brain.mode!=='relocate')mode='relocate';
  }
  switchMode(brain,mode);e.path=[];
  if(mode==='relocate')goTo(sim,e,brain,waypoint(sim,e,brain,2));
}

/** Kør fjendens ENE tidsstep (kun kaldt i fjendefasen af turns.js). */
export function updateEnemy(sim,e,dt){
  if(e.state!=='hostile'||e.stunUntil>sim.time){e.tracking=false;return}
  const brain=e.brain??(e.brain=createEnemyBrain(e.id)),profile=sim.mission.difficulty;
  const visible=sim.units.filter(u=>sim.canDetect(e,u)).sort((a,b)=>dist(a,e)-dist(b,e));
  const target=visible[0],wasTracking=e.tracking;
  if(target){
    e.tracking=true;brain.lastSeen={x:target.x,y:target.y};brain.seenAt=sim.time;
    const changed=brain.targetId!==target.id||!wasTracking;
    brain.targetId=target.id;
    if(changed||sim.time>=brain.nextDecision){
      // Svage, enkle fjender reagerer langsommere; Elite evaluerer oftere.
      chooseResponse(sim,e,brain,target);
      brain.nextDecision=sim.time+(profile.decision||1.9)*(.85+sim.random()*.30);
    }
    if(brain.mode==='approach'){
      e.facing=Math.atan2(target.y-e.y,target.x-e.x);
      sim.follow(e,target,2.9);
    }else if(brain.mode==='wait'||brain.mode==='alert'){
      e.path=[];e.facing=Math.atan2(target.y-e.y,target.x-e.x);
    }else if(!e.path.length){
      // En afsluttet omplacering giver hold i stedet for endeløs flygtning.
      switchMode(brain,'wait');e.facing=Math.atan2(target.y-e.y,target.x-e.x);
    }
    if(brain.mode!=='recover'&&sim.time>=e.attackAt&&sim.inRange(e,target,2.9)&&sim.canDetect(e,target))sim.enemyHit(e,target);
  }else{
    e.tracking=false;
    if(wasTracking){
      e.path=[];brain.targetId=null;switchMode(brain,'search');
      brain.nextDecision=sim.time+.45;brain.destination=null;
      // Vent et kort øjeblik: den skjulte betjents aktuelle position må aldrig læses.
      return;
    }
    if(brain.lastSeen&&sim.time-brain.seenAt<(profile.memory||4.5)){
      if(sim.time>=brain.nextDecision&&brain.mode==='search'&&!brain.destination){
        goTo(sim,e,brain,cell(brain.lastSeen));brain.nextDecision=sim.time+(profile.decision||1.9);
      }
      if(brain.mode==='search'&&brain.destination&&!e.path.length&&sim.time>=brain.nextDecision){
        e.facing+=Math.PI/2;brain.nextDecision=sim.time+1.1;
      }
    }else{
      if(brain.mode!=='patrol'){switchMode(brain,'patrol');e.path=[];brain.lastSeen=null;brain.destination=null;e.patrolAt=sim.time+.45}
      if(sim.time>e.patrolAt&&!e.path.length){
        goTo(sim,e,brain,waypoint(sim,e,brain,brain.personality==='restless'?3:2));
        e.patrolAt=sim.time+(profile.decision||1.9)+sim.random();
      }
    }
  }
  const speed=1.1*profile.speed*(brain.mode==='recover'?1.08:1);
  sim.walk(e,speed,dt);
}

/** Radiohændelser ændrer modstandsvilje og næste beslutning, også for hidtil skjulte kontakter.
 * Profilændring er en fiktiv global scenarieregel, ikke efterretninger om spillerens position.
 */
export function reactToStoryEvent(sim,event){
  let changed=0;
  for(const e of sim.enemies){
    if(e.state!=='hostile'||!e.brain)continue;
    const b=e.brain;
    if(!b.priority){
      const next=event.id==='blackout'||event.id==='control-transfer'?'guarded':event.id==='civilian-report'?'anxious':'unsettled';
      b.intent=next;
      e.resolve=Math.max(1,e.resolve-(event.id==='civilian-report'?12:6));
    }
    b.nextDecision=sim.time;
    b.storyChanges++;changed++;
  }
  return changed;
}
