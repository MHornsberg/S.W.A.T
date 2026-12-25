import {CAREER_POINTS} from './career.js';
import {initBankNegotiation,handleDialogueResult,refreshThreat} from './bank-negotiation.js';
/** SPILLOGIK OG SIMULATION: friendly officers, fjender, civile og deres tilstande. Ingen HTML eller Phaser. */
// Renderer-independent fictional arcade simulation. All values are game balance,
 // not real-world weapon specifications or police procedures.
import {layoutForMission,isWalkable,findPath,SIZE,blocksSight} from './world.js';
import {missionFor,emptyExperience,emptyService} from './model.js';
import {scenarioFor} from './scenarios.js';
import {FogOfWar} from './fog.js';
import {createEnemyBrain,updateEnemy} from './enemy-ai.js';
import {oppositionPositions,openingFor,unsafeShot,protectedContact,damageSummary} from './operations.js';
import {doorAt,doorById,doorAdjacentCells,atDoor,containsActor,DOOR_ACTION_SECONDS} from './doors.js';
import {terrainSpeed} from './terrains.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cell=p=>({x:Math.floor(p.x),y:Math.floor(p.y)});
const center=p=>({x:p.x+.5,y:p.y+.5});
const resolved=e=>e.state==='arrested'||e.state==='down';
/** Afstande og abstrakte hastigheder for civile, der ledsages af en betjent. */
export const ESCORT={joinRange:1.15,followRange:.75,regroupRange:1.55,separatedRange:3,extractRange:.85,baseSpeed:1.8};
/** Fjendens spilbaserede synsfelt og nærhedstjek. */
export const ENEMY_SIGHT={range:5.6,halfAngle:Math.PI*.35,closeRange:1.05};
const turnDifference=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
/** Basisklasse: regler for bevægelse, handlinger og missionens resultat; TurnMissionSimulation styrer rækkefølgen. */
export class MissionSimulation {
  /** Opret mission, venlige betjente, fjender, civile, fog og starttilstande fra kampagne eller scenarie. */
  constructor(campaign,difficulty='normal',scenarioId=null,seed=null){
    this.mission=scenarioFor(scenarioId,difficulty)||missionFor(campaign.level,difficulty,campaign.storyHistory);this.scenarioId=scenarioId&&scenarioFor(scenarioId,difficulty)?scenarioId:null;this.controlTime=0;this.controlState='unoccupied';this.failureReason='';this.layout=layoutForMission(this.mission);this.time=0;this.result=null;this.randomState=(seed??(12481+this.mission.level*173+this.mission.enemyCount*93))>>>0;this.lastRecon=-1;this.lastFog=-1;
    this.consequences=[];this.consequenceIds=new Set();this.onConsequence=null;this.events=[];this.log=[this.mission.lead||'Operation started. Select an officer and issue orders.'];
    const spawn=this.layout.spawn;
    const available=[...(this.layout.formation||[])];
    if(!available.length)for(let x=0;x<this.layout.size;x++)for(let y=0;y<this.layout.size;y++)if(isWalkable(x,y,this.layout)&&Math.hypot(x-spawn.x,y-spawn.y)<3.3)available.push({x,y});
    available.sort((a,b)=>dist(a,spawn)-dist(b,spawn));
    // FRIENDLY: aktive politibetjente. Officer er den permanente profil; unit er missionens midlertidige figur.
    this.units=campaign.roster.map((officer,i)=>{const modifiers=officer.modifiers;return {...center(available[i%available.length]),officer,id:officer.id,hp:modifiers.maxHealth,maxHp:modifiers.maxHealth,stamina:modifiers.maxStamina,maxStamina:modifiers.maxStamina,sprint:false,walked:0,earnedXP:emptyExperience(),service:emptyService(),seenContacts:new Set(),lastActionAt:-10,state:'ready',order:null,path:[],attackAt:0,skillAt:0,shieldUntil:0,shieldBy:null,focusUntil:0,repathAt:0,inCover:false,kitUsed:false,detected:false,modifiers,facing:0}});
    // Patrol positions are selected from reachable tiles; extra opponents spread around the map.
    const positions=oppositionPositions(this.layout,this.units,this.mission.enemyCount,isWalkable);
    this.opening=openingFor(this.mission);
    // ENEMY: fjendtlige figurer, deres HP, tilstand (hostile/surrendered/arrested/down) og rute.
    this.enemies=Array.from({length:this.mission.enemyCount},(_,i)=>{
      const p=positions[i%positions.length],hp=Math.round((75+Math.min(45,(this.mission.level-1)*3))*this.mission.difficulty.health);
      return {...center(p),home:center(p),id:i+1,hp,maxHp:hp,resolve:(this.mission.priorityId===i+1?135:100)+(this.mission.context?.resolveDelta||0),state:'hostile',path:[],attackAt:1+i*.28,stunUntil:0,repathAt:0,patrolAt:2+i*.35,patrolStep:0,facing:Math.atan2(this.layout.spawn.y-p.y,this.layout.spawn.x-p.x),tracking:false,brain:createEnemyBrain(i+1,this.mission.goal==='warrant'&&this.mission.intent==='defiant'&&i+1!==this.mission.priorityId?(i%2?'anxious':'guarded'):this.mission.intent,this.mission.priorityId===i+1)};
    });
    // Bankens spilbalance: personlig modstand, ikke virkelige procedurer.
    if(this.mission.hostageScene)for(const e of this.enemies){
      e.resolve=Math.round((90+(e.id%3)*16)*this.mission.difficulty.health);
      e.maxResolve=e.resolve;
      e.lastDialogueWindow=-1;
    }
    // CIVILIAN: midlertidige civile med reference til eskorte via rescuerId.
    this.civilians=Array.from({length:this.mission.civilianCount},(_,i)=>({...center(this.layout.civilianCells[i]),origin:center(this.layout.civilianCells[i]),id:i+1,state:'hostage',path:[],rescuerId:null,waiting:false,regrouping:false,repathAt:0,guardId:null}));
    if(this.mission.goal==='hostage'){this.civilians.forEach((c,i)=>c.guardId=this.enemies[i%this.enemies.length].id)}
    else if(this.civilians.length&&(this.scenarioId==='harbor-rescue'||this.mission.level>=2)){const c=this.civilians[0],guard=[...this.enemies].sort((a,b)=>dist(c,a)-dist(c,b))[0];if(guard)c.guardId=guard.id}
    if(this.mission.hostageScene)initBankNegotiation(this,seed);
    this.fogEnabled=true;this.assisted=false;this.fog=new FogOfWar(this.layout);this.fog.update(this);
  }
  /** Registrér kun verificerede negative spiludfald, én gang per ID. */
  recordConsequence(id,reason,amount){
    if(this.result||this.consequenceIds.has(id))return false;
    this.consequenceIds.add(id);
    const entry={id,reason,amount};this.consequences.push(entry);this.onConsequence?.(entry);return true;
  }
  loseCivilian(c,reason='Civilian lost.'){
    if(this.result||!c||!this.civilians.includes(c)||!['hostage','evacuating'].includes(c.state))return false;
    c.state='lost';c.atRisk=false;c.waiting=false;c.rescuerId=null;c.path=[];if(this.visibleToSquad(c))this.fog.confirm('civilian',c);
    this.recordConsequence('civilian-lost-'+c.id,reason,CAREER_POINTS.lost);
    this.failureReason=reason;this.result='failure';this.report(reason);return true;
  }
  /** Skriv en besked i den korte missionslog. */
  report(msg){this.log.unshift(msg);this.log.length=Math.min(5,this.log.length)}
  /** Deterministisk pseudotilfældighed så spilmekanik kan reproduceres i tests. */
  random(){this.randomState=(Math.imul(this.randomState,1664525)+1013904223)>>>0;return this.randomState/4294967296}
  /** Registrér optjent erfaring for en betjent under den nuværende mission. */
  award(unit,track,amount){
    if(!unit||!Number.isFinite(amount)||amount<=0||!(track in unit.earnedXP))return;
    const limits={combat:320,negotiation:320,civilian:300,fitness:45,support:100,recon:120};
    unit.earnedXP[track]=Math.min(limits[track],unit.earnedXP[track]+Math.round(amount));
  }
  /** Lav et opslag af missionens XP pr. betjent til kampagnens belønning. */
  get actionExperience(){return Object.fromEntries(this.units.map(u=>[u.id,{...u.earnedXP}]))}
  /** Lav et opslag af missionens tjenestetællere pr. betjent. */
  get missionService(){return Object.fromEntries(this.units.map(u=>[u.id,{...u.service}]))}
  /** Slå sprint til/fra hvis betjenten har stamina og ikke eskorterer. */
  setSprint(unitId,on){const u=this.units.find(u=>u.id===unitId&&u.hp>0);if(!u||this.result)return false;u.sprint=!!on&&u.stamina>10&&!this.escortedBy(u).length;return true}
  /** Beregn spillets aktuelle træfsandsynlighed ud fra stats, stamina og cover. */
  effectiveAccuracy(u){return Math.max(.35,Math.min(.99,u.modifiers.accuracy*(u.stamina<20?.70:u.stamina<40?.86:1)*(u.inCover?1.05:1)))}
  /** Gendan stamina efter pause; cover giver hurtigere genopladning. */
  recover(u,dt){if(this.time-u.lastActionAt>.55)u.stamina=Math.min(u.maxStamina,u.stamina+(u.inCover?17:12)*u.modifiers.staminaRecovery*dt)}
  /** Optjen erfaring ved opdagelse af nye kontakter. */
  trainRecon(){
    if(this.time-this.lastRecon<.40)return;this.lastRecon=this.time;
    for(const u of this.units){if(u.hp<=0)continue;for(const e of this.enemies){if(e.state==='hostile'&&!u.seenContacts.has(e.id)&&this.inRange(u,e,this.officerSight(u))){u.seenContacts.add(e.id);this.award(u,'recon',8)}}}
  }
  /** Undersøg om bygninger blokerer sigtelinjen mellem to objekter. */
  canSee(a,b){const length=dist(a,b);for(let n=.25;n<length;n+=.25){const t=n/length;const x=Math.floor(a.x+(b.x-a.x)*t),y=Math.floor(a.y+(b.y-a.y)*t);if(blocksSight(x,y,this.layout))return false}return true}
  /** Kontrollér både afstand og fri sigtelinje. */
  inRange(a,b,range){return dist(a,b)<=range&&this.canSee(a,b)}
  // Enemy perception is a directional cone, a range, and unobstructed line of sight.
  // Cover and camouflage modify detection in abstract game units.
  /** Beregn fjendens synsradius med spillets camouflage- og synsmodifikatorer. */
  sightRange(enemy,unit=null){
    const base=ENEMY_SIGHT.range*(this.mission.difficulty.speed>=1.2?1.12:1);
    return unit?Math.max(ENEMY_SIGHT.closeRange,base*unit.modifiers.concealment*(unit.inCover?.43:1)):base
  }
  /** Undersøg om fjenden faktisk opdager en bestemt betjent. */
  canDetect(enemy,unit){
    if(enemy.state!=='hostile'||enemy.stunUntil>this.time||unit.hp<=0)return false;
    const d=dist(enemy,unit);if(d>this.sightRange(enemy,unit)||!this.canSee(enemy,unit))return false;
    if(d<=ENEMY_SIGHT.closeRange)return true;
    if(unit.inCover&&this.coverOccludes(enemy,unit))return false;
    return turnDifference(Math.atan2(unit.y-enemy.y,unit.x-enemy.x),enemy.facing)<=ENEMY_SIGHT.halfAngle
  }
  /** Beregn den venlige betjents synsradius. */
  officerSight(unit){return 6.4+unit.modifiers.vision+(unit.officer.skill===3?1:0)}
  /** En kontakt er synlig, hvis mindst én aktiv betjent kan se den. */
  hasSquadSight(entity){return this.units.some(u=>u.hp>0&&this.inRange(u,entity,this.officerSight(u)))}
  /** Spillerens fog kan slås fra; fjendens syn, cover og fysiske sigtelinjer er uændrede. */
  visibleToSquad(entity){return !this.fogEnabled||this.hasSquadSight(entity)}
  setFogEnabled(enabled){this.fogEnabled=!!enabled;if(!enabled)this.assisted=true;this.fog.setRevealed(!enabled);this.fog.update(this)}
  // The concrete block drawn on a marked cell also occludes a crouched
  // officer from that side. This is purely the geometry of the game tile.
  /** Test om et punkt ligger inde i cover-objektets udstrækning. */
  coverBlocks(x,y,cover){if(cover?.sources)return cover.sources.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.d);return !!cover&&x>=cover.x+.08&&x<=cover.x+.34&&y>=cover.y+.12&&y<=cover.y+.87}
  /** Test om cover skærmer en betjent fra en observatør. */
  coverOccludes(observer,unit){
    const c=this.coverAt(unit);if(!c)return false;const d=dist(observer,unit),angle=Math.atan2(unit.y-observer.y,unit.x-observer.x);
    for(let r=0;r<d;r+=.055)if(this.coverBlocks(observer.x+Math.cos(angle)*r,observer.y+Math.sin(angle)*r,c))return true;return false
  }
  // Vision overlay is clipped to the same building footprints and low cover.
  /** Beregn den grafiske synslinjes endepunkt. */
  sightRay(origin,angle,range,cover=null){let r=0;for(;r<range;r+=.12){const x=origin.x+Math.cos(angle)*r,y=origin.y+Math.sin(angle)*r;if(blocksSight(Math.floor(x),Math.floor(y),this.layout)||this.coverBlocks(x,y,cover))break}const length=Math.max(0,Math.min(range,r-.09));return {x:origin.x+Math.cos(angle)*length,y:origin.y+Math.sin(angle)*length}}
  /** Find cover på en bestemt position. */
  coverAt(position){const c=cell(position);return this.layout.coverCells.find(p=>p.x===c.x&&p.y===c.y)}
  /** Find et tilgængeligt cover-felt med hensyn til kort og fog. */
  nearestCover(unit,excluded=[],requireSight=false){
    const start=cell(unit);const valid=this.layout.coverCells.filter(c=>(!requireSight||this.fog.state(c.x,c.y)>0)&&!excluded.some(p=>p.x===c.x&&p.y===c.y)).map(c=>({c,path:findPath(start,c,this.layout)})).filter(({c,path})=>path.length||c.x===start.x&&c.y===start.y);
    valid.sort((a,b)=>a.path.length-b.path.length||dist(a.c,start)-dist(b.c,start));return valid[0]?.c
  }
  /** Brug medkit én gang, hvis betjenten har den og mangler HP. */
  useKit(unitId){const u=this.units.find(u=>u.id===unitId&&u.hp>0);if(!u||this.result||!u.modifiers.medkit||u.kitUsed||u.hp>=u.maxHp)return false;const before=u.hp;u.hp=Math.min(u.maxHp,u.hp+Math.round(35*(1+u.modifiers.healingBonus)));u.kitUsed=true;this.award(u,'support',(u.hp-before)/2);this.events.push({type:'skill',x:u.x,y:u.y,ttl:.55});this.report(u.officer.name+' used a field medical kit.');return true}
  /** Beregn og gem en rute til destinationen. */
  go(actor,destination){const c=cell(actor),end=cell(destination);actor.path=findPath(c,end,this.layout);if(c.x===end.x&&c.y===end.y&&dist(actor,center(end))>.05)actor.path=[end]}
  /** Opdatér rute til et bevægeligt mål. */
  follow(actor,target,range=.9){
    if(this.inRange(actor,target,range)){actor.path=[];return true}
    if(this.time>=actor.repathAt||!actor.path.length){actor.repathAt=this.time+.45;this.go(actor,target)}return false
  }
  /** Skift dørtilstand. Ved lukning må der ikke være nogen i åbningen. */
  setDoorOpen(door,open,actor){
    if(door.open===open)return true;
    if(!open&&[...this.units.filter(u=>u.hp>0),...this.enemies.filter(e=>['hostile','surrendered'].includes(e.state)),...this.civilians.filter(c=>['hostage','evacuating'].includes(c.state))].some(a=>containsActor(door,a))){
      if(actor?.officer)this.report(door.name+' cannot close: doorway occupied.');
      return false;
    }
    door.open=open;door.changedAt=this.time;
    if(actor?.officer){this.fog.doors.set(door.id,open);this.report(actor.officer.name+' '+(open?'opened ':'closed ')+door.name+'.')}
    this.fog.update(this);
    return true;
  }
  /** Rute til en tilgængelig side af en dør, aldrig ind i selve dørfeltet. */
  doorApproach(actor,door){
    const from=cell(actor);
    return doorAdjacentCells(door).filter(p=>isWalkable(p.x,p.y,this.layout)&&!doorAt(this.layout,p.x,p.y)).map(p=>({p,path:findPath(from,p,this.layout)})).filter(({p,path})=>(p.x===from.x&&p.y===from.y)||path.length&&!path.some(c=>containsActor(door,center(c)))).sort((a,b)=>a.path.length-b.path.length)[0]||null;
  }
  /** Flyt en figur langs dens rute og håndtér nåede rutepunkter. */
  walk(actor,speed,dt){
    const p=actor.path[0];if(!p)return;
    const door=doorAt(this.layout,p.x,p.y);
    // En rute må gerne gå via en dør; figuren åbner den, venter på animationen og fortsætter.
    if(door&&!door.open){this.setDoorOpen(door,true,actor);return}
    if(door&&this.time-door.changedAt<DOOR_ACTION_SECONDS)return;
    const target=center(p),d=dist(actor,target),step=speed*terrainSpeed(this.layout,actor.x,actor.y)*dt;if(d>.05){actor.facing=Math.atan2(target.y-actor.y,target.x-actor.x);if(actor.officer)actor.inCover=false;}
    // Animationens afstandstæller opdateres kun når figuren reelt flytter sig.
    actor.strideDistance=(actor.strideDistance||0)+Math.min(d,step);
    if(d<=step){actor.x=target.x;actor.y=target.y;actor.path.shift()}else{actor.x+=(target.x-actor.x)*step/d;actor.y+=(target.y-actor.y)*step/d}
  }
  /** Find om en civil stadig bevogtes af en fjendtlig figur. */
  /** Bank: gidsler bliver på gulvet, indtil deres tilknyttede kontakt er afklaret.
   * Tilstanden udledes af simulationen og ændrer ikke fog eller turregler. */
  hostageStatus(c){
    if(c.state==='lost')return 'lost';
    if(c.state==='safe')return 'safe';
    if(c.state==='evacuating')return c.waiting?'waiting':'escorted';
    return this.activeGuard(c)?'held':'released';
  }
  activeGuard(c){return this.enemies.find(e=>e.id===c.guardId&&e.state==='hostile')||null}
  /** Validér og aktivér en ordre for én betjent. Turklassen køsætter først ordren. */
  order(unitId,type,target,requireSight=false){
    if(this.result)return false;const u=this.units.find(u=>u.id===unitId&&u.hp>0);if(!u)return false;
    if(type==='door'){
      const d=doorById(this.layout,target?.id);if(!d||typeof target.open!=='boolean'||requireSight&&!d.cells.some(p=>this.fog.state(p.x,p.y)>0))return false;
      const approach=this.doorApproach(u,d);if(!approach)return false;
      u.order={type:'door',target:d,open:target.open};u.path=approach.path;return true;
    }
    if(type==='hold'){u.order=null;u.path=[];this.report(u.officer.name+' holding position.');return true}
    if(type==='cover'){
      const point=target?this.layout.coverCells.find(p=>p.x===target.x&&p.y===target.y):this.nearestCover(u,[],requireSight);
      if(!point||requireSight&&!this.fog.state(point.x,point.y)){this.report('No known reachable cover available.');return false}
      u.order={type:'cover',target:center(point)};this.go(u,u.order.target);
      if(!u.path.length&&this.coverAt(u)){u.inCover=true;u.order=null;this.report(u.officer.name+' in cover.')}
      else this.report(u.officer.name+' moving to cover.');return true
    }
    if(type==='move'){if(!target||!isWalkable(target.x,target.y,this.layout))return false;u.inCover=false;u.order={type,target:center(target)};this.go(u,u.order.target);return true}
    if(type==='engage'||type==='arrest'||type==='negotiate'){
      const e=this.enemies.find(e=>e.id===target&&!resolved(e));if(!e||requireSight&&!this.visibleToSquad(e))return false;

      if(type==='engage'&&protectedContact(this,e)){this.report('Contact protected by civilian safety rules. Use dialogue.');return false}
      if(type==='engage'&&e.state==='surrendered')type='arrest';if(type==='negotiate'&&e.state!=='hostile')return false;
      u.order={type,target:e,requireSight,lastKnown:{x:e.x,y:e.y}};u.path=[];u.repathAt=0;this.report(u.officer.name+': '+(type==='engage'?'Engaging':type==='negotiate'?'Negotiating with':'Arrest order')+' suspect '+e.id+'.');return true
    }
    if(type==='rescue'){
      const c=this.civilians.find(c=>c.id===target&&(c.state==='hostage'||c.state==='evacuating'));
      if(!c||requireSight&&!this.visibleToSquad(c)&&c.state!=='evacuating')return false;
      // A replacement officer travels to the civilian; never order a civilian
      // to abandon their escort and cross the city to the new officer.
      if(c.state==='evacuating'&&c.rescuerId===u.id){u.order={type:'escort',target:c};u.path=[];u.repathAt=0;this.report(u.officer.name+' resumed escort.');return true}
      u.order={type:c.state==='evacuating'?'rendezvous':this.activeGuard(c)?'hostage-negotiation':'rescue',target:c,requireSight,lastKnown:{x:c.x,y:c.y}};
      u.path=[];u.repathAt=0;this.report(u.officer.name+': '+(c.state==='evacuating'?'Rendezvous with':'Rescuing')+' civilian '+c.id+'.');return true
    }
    return false
  }
  /** Fordel en spillerordre på aktive betjente i holdet. */
  groupOrder(type,target,requireSight=false){
    const units=this.units.filter(u=>u.hp>0);
    if(this.mission.hostageScene&&['arrest','engage'].includes(type)){
      const e=this.enemies.find(e=>e.id===target&&!resolved(e));
      if(!e)return false;

      if(type==='engage'&&protectedContact(this,e)){this.report('Contact protected by civilian safety rules. Use dialogue.');return false}
    }
    if(requireSight&&['engage','arrest','negotiate'].includes(type)&&!this.enemies.some(e=>e.id===target&&!resolved(e)&&this.visibleToSquad(e)))return false;
    if(type==='move'){
      if(!target||!isWalkable(target.x,target.y,this.layout))return false;
      const cells=[];for(let x=0;x<SIZE;x++)for(let y=0;y<SIZE;y++)if(isWalkable(x,y,this.layout))cells.push({x,y});
      cells.sort((a,b)=>dist(a,target)-dist(b,target));units.forEach((u,i)=>this.order(u.id,type,cells[i%cells.length]));
    }else if(type==='cover'){
      const reserved=[];for(const u of units){const point=this.nearestCover(u,reserved,requireSight);if(point){reserved.push(point);this.order(u.id,'cover',point,requireSight)}}
    }else if(type==='rescue'){
      const civilian=this.civilians.find(c=>c.id===target&&(c.state==='hostage'||c.state==='evacuating'));if(!civilian||requireSight&&!this.visibleToSquad(civilian)&&civilian.state!=='evacuating')return false;
      const nearest=units.sort((a,b)=>dist(a,civilian)-dist(b,civilian))[0];if(nearest)this.order(nearest.id,type,target,requireSight);
    }else if(this.mission.hostageScene&&this.round!==undefined&&type==='negotiate'){
      // Ét dialogforsøg per kontakt; andre betjente kan få selvstændige ordrer.
      const e=this.enemies.find(e=>e.id===target&&e.state==='hostile');if(!e)return false;
      const best=units.sort((a,b)=>(b.officer.skill===1)-(a.officer.skill===1)||dist(a,e)-dist(b,e))[0];
      return !!best&&this.order(best.id,type,target,requireSight);
    }else units.forEach(u=>this.order(u.id,type,target,requireSight));
    return true
  }
  /** Ændr en fjendes tilstand til overgivelse og registrér kontakt/erfaring. */
  surrender(e,u=null,source='combat'){if(e.state!=='hostile')return;e.state='surrendered';e.path=[];this.fog.confirm('enemy',e);if(u){if(source==='negotiation'){u.service.negotiations++;this.award(u,'negotiation',35);const hostages=this.civilians.filter(c=>c.guardId===e.id&&c.state==='hostage');if(hostages.length){u.service.hostageNegotiations+=hostages.length;this.award(u,'negotiation',25*hostages.length);this.report(u.officer.name+' negotiated release of '+hostages.length+' hostage(s).')}}else this.award(u,'combat',18)}this.report('Suspect '+e.id+' surrendered. Arrest required.');if(this.mission.hostageScene){refreshThreat(this);if(source==='negotiation')this.onDialogueSurrender?.(e)}}
  /** Afslut en anholdelse, efter at spillets modstandskontrol er bestået. */
  completeArrest(t,u){
    t.state='arrested';
    t.path=[];
    this.fog.confirm('enemy',t);
    u.order=null;
    u.path=[];
    u.service.arrests++;
    this.award(u,'negotiation',25);
    this.report('Suspect '+t.id+' arrested.');
    if(this.mission.hostageScene)refreshThreat(this);
  }

  /** Fiktiv modstandskontrol: én tvungen anholdelse per kontakt og runde. */
  forceBankArrest(t,u){
    const window=this.round??Math.floor(this.time/2.5);
    u.order=null;
    u.path=[];
    if(t.lastArrestWindow===window)return false;
    t.lastArrestWindow=window;
    if(protectedContact(this,t)){
      this.recordConsequence('bank-arrest-risk-'+t.id+'-'+window,
        'Forced arrest while a hostage is at risk',CAREER_POINTS.risk);
    }
    t.resolve=Math.max(0,t.resolve-24);
    if(t.resolve===0){
      this.surrender(t,u,'combat');
      this.completeArrest(t,u);
      return true;
    }
    this.report('Suspect '+t.id+' resisted arrest. Resolve '+t.resolve+'/'+t.maxResolve+'. Negotiate or try again next round.');
    return false;
  }

  /** Reducér en fjendes abstrakte modstand ved forhandling. */
  persuade(e,u,amount,interactive=false){if(e.state!=='hostile')return false;
    if(this.mission.hostageScene){
      const window=this.round??Math.floor(this.time/2.5);
      if(e.lastDialogueWindow===window)return false;
      e.lastDialogueWindow=window;
      // Én begrænset dialoghandling i hver spilrunde. Specialisten har en bonus.
      amount=Math.min(amount,interactive?(u.officer.skill===1?44:40):(u.officer.skill===1?38:26));
    }
    const before=e.resolve;e.resolve=Math.max(0,e.resolve-Math.round(amount*(1+u.modifiers.negotiationBonus)));this.award(u,'negotiation',Math.max(1,(before-e.resolve)/5));u.lastActionAt=this.time;if(e.resolve<=0)this.surrender(e,u,'negotiation');
    if(this.mission.hostageScene)handleDialogueResult(this,e,before-e.resolve,'dialogue-'+e.id+'-'+e.lastDialogueWindow,interactive);
    if(this.mission.hostageScene&&e.state==='hostile')this.report('Suspect '+e.id+' refuses surrender · resolve '+e.resolve+'/'+e.maxResolve+'.');
    return true}
  /** Aktivér betjentens specialevne med cooldown. */
  skill(unitId){
    const u=this.units.find(u=>u.id===unitId&&u.hp>0);if(!u||this.result||u.skillAt>this.time)return false;
    u.skillAt=this.time+15;u.lastActionAt=this.time;const role=u.officer.skill;
    if(role===0){u.shieldUntil=this.time+6;u.shieldBy=u.id}
    if(role===1)for(const e of this.enemies){if(e.state==='hostile'&&this.inRange(u,e,4.2)){this.persuade(e,u,60)}}
    if(role===2)for(const ally of this.units){if(ally.hp>0&&dist(u,ally)<3.5){const before=ally.hp;ally.hp=Math.min(ally.maxHp,ally.hp+Math.round(45*(1+u.modifiers.healingBonus)));this.award(u,'support',(ally.hp-before)/2)}}
    if(role===3)u.focusUntil=this.time+7;
    if(role===4)for(const e of this.enemies){if(e.state==='hostile'&&this.inRange(u,e,4)&&e.stunUntil<=this.time){e.stunUntil=this.time+5;this.award(u,'support',6)}}
    if(role===5)for(const ally of this.units){if(ally.hp>0&&dist(u,ally)<3.5){ally.shieldUntil=this.time+7;ally.shieldBy=u.id}}
    this.events.push({type:'skill',x:u.x,y:u.y,ttl:.55});this.report(u.officer.name+' activated '+u.officer.specialization.ability+'.');return true
  }
  /** Opret en kortvarig grafisk effekt for et skud. */
  shot(from,to,enemy,miss=false){
    this.events.push({type:'shot',from:{x:from.x,y:from.y},to:{x:to.x+(miss?.40:0),y:to.y+(miss?.35:0)},enemy,miss,ttl:.14})
  }
  /** Beregn en fiktiv spillerhandlings hit/miss efter spillets stats. */
  fire(e,u){
    if(e.state!=='hostile')return false;
    if(unsafeShot(this,e,u)){u.attackAt=this.time+.8;this.report('Safety hold: civilian too close. Switching to dialogue.');u.order={type:'negotiate',target:e,requireSight:u.order?.requireSight,lastKnown:{x:e.x,y:e.y}};u.path=[];u.repathAt=0;return false}
    const accuracy=this.effectiveAccuracy(u);u.service.shots++;u.stamina=Math.max(0,u.stamina-3.5);u.lastActionAt=this.time;
    u.attackAt=this.time+1/(u.modifiers.cadence*(u.focusUntil>this.time?1.45:1)*(u.stamina<20?.82:1));
    if(this.random()<accuracy){this.hit(e,u);return true}
    this.shot(u,e,false,true);return false
  }
  /** Ændr fjendens HP/tilstand og registrér betjentens erfaring. */
  hit(e,u){
    if(e.state!=='hostile')return;
    this.shot(u,e,false);u.service.hits++;this.award(u,'combat',4);
    e.resolve-=u.modifiers.weaponResolve+(u.officer.skill===1?10:0)+u.modifiers.resolveBonus;
    // Taking a hit may turn a suspect, but never grants vision through walls.
    e.facing=Math.atan2(u.y-e.y,u.x-e.x);
    e.hp=Math.max(0,e.hp-u.modifiers.weaponDamage);
    if(e.hp<=0){e.state='down';e.path=[];this.fog.confirm('enemy',e);u.service.neutralized++;this.award(u,'combat',45);this.report('Suspect '+e.id+' neutralized.')}
    else if(e.resolve<=0||(this.mission.priorityId!==e.id&&e.hp<=e.maxHp*.30))this.surrender(e,u,'combat')
  }
  /** Træk HP fra en venlig betjent efter regler for spillets rustning og cover. */
  enemyHit(e,u){
    this.shot(e,u,true);
    const raw=(7+Math.min(8,this.mission.level*.8))*this.mission.difficulty.damage*u.modifiers.damage*(u.inCover?.50:1);
    const shielded=u.shieldUntil>this.time,damage=raw*(shielded?.35:1);u.damageTaken=(u.damageTaken||0)+Math.min(u.hp,damage);u.hp=Math.max(0,u.hp-damage);
    if(u.hp<=u.maxHp*.25&&u.damageTaken>0)this.recordConsequence('officer-risk-'+u.id,'Officer '+u.officer.name+' placed at critical risk',CAREER_POINTS.risk);
    if(shielded)this.award(this.units.find(a=>a.id===u.shieldBy),'support',Math.max(1,(raw-damage)/2));
    e.attackAt=this.time+1.25/this.mission.difficulty.speed;
    if(u.hp===0){u.path=[];u.order=null;u.state='down';u.sprint=false;this.report('Officer '+u.officer.name+' is incapacitated.')}
  }
  /** Find den levende betjent, der er ansvarlig for en civil. */
  escortFor(c){return this.units.find(u=>u.id===c.rescuerId&&u.hp>0)||null}
  /** Find alle civile, som en bestemt betjent ledsager. */
  escortedBy(u){return this.civilians.filter(c=>c.state==='evacuating'&&c.rescuerId===u.id)}
  /** Beregn fælles abstrakt tempo ved eskortering. */
  escortSpeed(u){return ESCORT.baseSpeed+(u?.modifiers.escortBonus||0)}
  /** Tilknyt den civile til betjenten og opret escort-ordre. */
  beginEscort(u,c){
    if(this.activeGuard(c)&&c.state==='hostage')return false;
    const previous=this.escortFor(c);
    // Transfer only after physically meeting the civilian.
    if(previous&&previous!==u&&previous.order?.type==='escort'&&previous.order.target===c){previous.order=null;previous.path=[]}
    c.state='evacuating';c.rescuerId=u.id;c.waiting=false;c.regrouping=false;c.path=[];c.repathAt=0;
    this.fog.confirm('civilian',c);u.sprint=false;u.inCover=false;u.order={type:'escort',target:c};u.path=[];u.repathAt=0;
    this.go(u,center(this.layout.extract));this.report('Civilian '+c.id+' following '+u.officer.name+' to evacuation.');
    return true;
  }
  /** Opdatér en civil, så vedkommende venter, følger eller evakueres sammen med sin betjent. */
  civilianTick(c,dt){
    if(c.state!=='evacuating')return;
    const escort=this.escortFor(c),evac=center(this.layout.extract);
    // Civilians never receive an independent path to the exit.
    if(!escort||dist(c,escort)>ESCORT.separatedRange){c.waiting=true;c.regrouping=false;c.path=[];return}
    c.waiting=false;c.regrouping=dist(c,escort)>ESCORT.regroupRange;
    if(this.follow(c,escort,ESCORT.followRange))c.path=[];
    else this.walk(c,this.escortSpeed(escort),dt);
    if(dist(escort,evac)<=ESCORT.extractRange&&dist(c,evac)<=ESCORT.extractRange&&this.canSee(c,escort)){
      c.state='safe';c.waiting=false;c.regrouping=false;c.path=[];this.fog.confirm('civilian',c);escort.service.civiliansRescued++;this.award(escort,'civilian',65);this.report('Civilian '+c.id+' safely evacuated with '+escort.officer.name+'.')
    }
  }
  /** Én venlig betjents handlinger i et tidsstep: ordre, bevægelse, evne, stamina og mål. */
  unitTick(u,dt){
    if(u.hp<=0)return;const o=u.order;
    if(o){
      const t=o.target;
      const contactOrder=o.requireSight&&['engage','arrest','negotiate','rescue','hostage-negotiation'].includes(o.type);
      if(contactOrder&&!this.visibleToSquad(t)&&!(o.type==='engage'&&resolved(t))){
        if(!o.contactLost||!u.path.length||this.time>=u.repathAt){this.go(u,o.lastKnown);u.repathAt=this.time+.7;o.contactLost=true}
        if(!u.path.length){u.order=null;this.report(u.officer.name+': contact lost. Search the last known area.')}
      }else {
      if(contactOrder){o.lastKnown={x:t.x,y:t.y};o.contactLost=false}
      if(o.type==='door'){
        if(atDoor(u,t)&&!u.path.length){this.setDoorOpen(t,o.open,u);u.order=null;}
        else if(!u.path.length){const a=this.doorApproach(u,t);if(a)u.path=a.path;else u.order=null;}
      }else if(o.type==='move'){if(!u.path.length)u.order=null}
      else if(o.type==='cover'){if(!u.path.length){u.order=null;u.inCover=!!this.coverAt(u);if(u.inCover)this.report(u.officer.name+' in cover.')}}
      else if(o.type==='engage'){
        if(resolved(t)){u.order=null;u.path=[]}
        else if(t.state==='surrendered'){u.order={...o,type:'arrest',target:t};u.path=[];u.repathAt=0}
        else if(this.follow(u,t,u.modifiers.weaponRange)&&this.time>=u.attackAt)this.fire(t,u);
      }else if(o.type==='negotiate'){
        if(t.state!=='hostile'){u.order=null;u.path=[]}
        else if(this.follow(u,t,3.2)&&this.time>=u.attackAt){this.persuade(t,u,u.officer.skill===1?45:28);u.attackAt=this.time+1.1;if(this.mission.hostageScene){u.order=null;u.path=[]}}
      }else if(o.type==='arrest'){
        if(resolved(t)){u.order=null;u.path=[]}
        else if(this.follow(u,t,1.15)){
          if(t.state==='hostile'){
            if(this.mission.hostageScene)this.forceBankArrest(t,u);
            else if(this.time>=u.attackAt){this.persuade(t,u,u.officer.skill===1?52:34);u.attackAt=this.time+.95}
          }else this.completeArrest(t,u);
        }
      }else if(o.type==='hostage-negotiation'){
        const guard=this.activeGuard(t);if(t.state!=='hostage'){u.order=null;u.path=[]}
        else if(!guard){u.order={...o,type:'rescue',target:t};u.path=[];u.repathAt=0}
        else if((!o.requireSight||this.visibleToSquad(guard))&&this.follow(u,guard,3.2)&&this.time>=u.attackAt){this.persuade(guard,u,u.officer.skill===1?45:28);u.attackAt=this.time+1.1;if(this.mission.hostageScene){u.order=null;u.path=[]}}
        else if(o.requireSight&&!this.visibleToSquad(guard)){this.follow(u,t,1.15);if(!u.path.length){u.order=null;this.report('Guard not visible. Search the area before negotiating.')}}
      }else if(o.type==='rescue'){
        if(t.state!=='hostage'){u.order=null;u.path=[]}
        else if(this.follow(u,t,ESCORT.joinRange))this.beginEscort(u,t);
      }else if(o.type==='rendezvous'){
        if(t.state!=='evacuating'){u.order=null;u.path=[]}
        else if(this.follow(u,t,ESCORT.joinRange))this.beginEscort(u,t);
      }else if(o.type==='escort'){
        if(t.state!=='evacuating'||t.rescuerId!==u.id){u.order=null;u.path=[]}
        else {
          const evac=center(this.layout.extract);
          const separated=this.escortedBy(u).find(c=>dist(c,u)>ESCORT.separatedRange);
          if(separated){o.returning=true;this.follow(u,separated,ESCORT.joinRange)}
          else if(o.returning||!u.path.length&&dist(u,evac)>.1){o.returning=false;this.go(u,evac)}
        }
      }
      }
    }
    const followers=this.escortedBy(u),before={x:u.x,y:u.y},sprinting=u.sprint&&u.stamina>10&&!followers.length,pace=u.stamina<15?.65:u.stamina<30?.85:1;
    let speed=u.officer.specialization.speed*u.modifiers.speed*(u.focusUntil>this.time?1.6:1)*(sprinting?1.55:1)*pace;
    // The officer controls the direction and slows or pauses to keep the civilian close.
    if(followers.length){
      u.sprint=false;speed=Math.min(speed,this.escortSpeed(u)*.9);
      if(followers.some(c=>dist(c,u)>ESCORT.regroupRange)&&!u.order?.returning)speed=0;
    }
    if(speed>0)this.walk(u,speed,dt);
    const traveled=dist(before,u);if(traveled>0.001){u.stamina=Math.max(0,u.stamina-(sprinting?17:6.5)*u.modifiers.staminaDrain*dt);u.walked+=traveled;while(u.walked>=3){this.award(u,'fitness',3);u.walked-=3}if(u.stamina<10)u.sprint=false}else this.recover(u,dt)
  }
  /** Én fjendes simulerede handlinger i et tidsstep. */
  enemyTick(e,dt){updateEnemy(this,e,dt)}
  /** Kontrollér scenariespecifikke betingelser for succes eller fiasko. */
  evaluate(dt){
    if(this.result)return;
    refreshThreat(this);
    if(this.civilians.some(c=>c.state==='lost')){this.result='failure';this.failureReason='A required civilian was lost.';this.report(this.failureReason);return;}
    const s=this.stats,goal=this.mission.goal;
    if(s.officers===0){this.result='failure';this.failureReason='All officers incapacitated.'}
    if(!this.result&&goal==='lockdown'&&s.officers<this.units.length){this.result='failure';this.failureReason='An officer was incapacitated. This scenario requires the whole squad.'}
    if(!this.result&&goal==='warrant'&&this.enemies.find(e=>e.id===this.mission.priorityId)?.state==='down'){this.result='failure';this.failureReason='The priority suspect was neutralized. An arrest was required.'}
    if(this.result==='failure'){this.report(this.failureReason);return}
    const allSafe=s.safe===s.civilians,allResolved=s.arrested+s.neutralized===this.enemies.length;
    if(goal==='rescue'&&allSafe)this.result='success';
    else if(goal==='control'){
      const point=center(this.mission.control);
      const inside=this.units.some(u=>u.hp>0&&dist(u,point)<=this.mission.control.radius);
      const contested=this.enemies.some(e=>e.state==='hostile'&&dist(e,point)<=this.mission.control.radius);
      this.controlState=contested?'contested':inside?'holding':'unoccupied';
      this.controlTime=inside&&!contested?Math.min(this.mission.control.seconds,this.controlTime+dt):0;
      if(this.controlTime>=this.mission.control.seconds)this.result='success';
    }else if(allResolved&&allSafe&&(goal!=='warrant'||this.enemies.find(e=>e.id===this.mission.priorityId)?.state==='arrested'))this.result='success';
    if(this.result==='success')this.report('Operation objectives completed.')
  }
  /** Returnér et objekt med missionsmålets titel, detaljer og fremskridt til HUD. */
  get objective(){
    const s=this.stats,goal=this.mission.goal;
    if(this.mission.hostageScene){const held=this.civilians.filter(c=>this.hostageStatus(c)==='held').length;return {title:'Protect all hostages',detail:s.safe+'/'+s.civilians+' safe · '+held+' held · '+this.negotiationState.toUpperCase(),progress:(s.arrested+s.neutralized+s.safe)/(this.enemies.length+s.civilians)}}
    if(goal==='rescue')return {title:'Evacuate civilians',detail:s.safe+'/'+s.civilians+' safe',progress:s.safe/s.civilians};
    if(goal==='control')return {title:'Hold objective zone',detail:Math.floor(this.controlTime)+' / '+this.mission.control.seconds+'s · '+this.controlState,progress:this.controlTime/this.mission.control.seconds};
    if(goal==='warrant'){const e=this.enemies.find(e=>e.id===this.mission.priorityId),known=this.fog.known('enemy',e.id);return {title:'Priority suspect: arrest alive',detail:'S'+e.id+' · '+(known?.state||'not located'),progress:(s.arrested+s.neutralized+s.safe)/(this.enemies.length+s.civilians)}}
    if(goal==='lockdown')return {title:'Secure district · no officer losses',detail:s.officers+'/'+this.units.length+' officers active',progress:(s.arrested+s.neutralized+s.safe)/(this.enemies.length+s.civilians)};
    return {title:'Secure and evacuate',detail:'All suspects and civilians',progress:(s.arrested+s.neutralized+s.safe)/(this.enemies.length+s.civilians)}
  }
  /** Basisklassens realtidstrin til ældre regressionstests; spillet bruger nu turns.js. */
  tick(dt){
    if(this.result)return;dt=Math.max(0,Math.min(.1,dt));this.time+=dt;
    this.events.forEach(e=>e.ttl-=dt);this.events=this.events.filter(e=>e.ttl>0);
    for(const u of this.units)this.unitTick(u,dt);
    for(const e of this.enemies)this.enemyTick(e,dt);
    for(const u of this.units)u.detected=this.enemies.some(e=>this.canDetect(e,u));
    this.trainRecon();
    for(const c of this.civilians)this.civilianTick(c,dt);
    if(this.time-this.lastFog>=.20){this.lastFog=this.time;this.fog.update(this)}
    this.evaluate(dt)
  }
  /** Tæl aktive betjente, fjendernes tilstande og evakuerede civile. */
  get quality(){return damageSummary(this)}
  get stats(){return {hostile:this.enemies.filter(e=>e.state==='hostile').length,surrendered:this.enemies.filter(e=>e.state==='surrendered').length,arrested:this.enemies.filter(e=>e.state==='arrested').length,neutralized:this.enemies.filter(e=>e.state==='down').length,safe:this.civilians.filter(c=>c.state==='safe').length,civilians:this.civilians.length,lost:this.civilians.filter(c=>c.state==='lost').length,officers:this.units.filter(u=>u.hp>0).length}}
}
