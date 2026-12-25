import {respondToDemand,evaluateCriticalThreat,refreshThreat,bankDialogueOffer,executeBankDialogue} from './bank-negotiation.js';
import {doorById} from './doors.js';
import {protectedContact} from './operations.js';
/**
 * TURBASERET SPILSTYRING
 * TurnMissionSimulation nedarver MissionSimulation (combat.js).
 * Basisklassen indeholder bevægelse, fjender, HP, stamina, cover, XP og escort.
 * Denne underklasse bestemmer HVORNÅR de forskellige parter må handle.
 *
 * Rækkefølge: planlægning → spillerens udførelse → fjendens udførelse → næste runde.
 * Spiluret er frosset under planlægning. Ingen handlinger udføres i baggrunden.
 */
import {MissionSimulation} from './combat.js';
import {isWalkable,findPath} from './world.js';
import {missionEventFor, applyMissionEvent} from './mission-events.js';
import {reactToStoryEvent} from './enemy-ai.js';
import {eventContext} from './story.js';

export const TURN_RULES = Object.freeze({playerSeconds:4,enemySeconds:2.5,controlRounds:3});
export const PHASES = Object.freeze({PLAN:'planning',PLAYER:'player',ENEMY:'enemy'});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const resolved=e=>e.state==='arrested'||e.state==='down';

export class TurnMissionSimulation extends MissionSimulation {
  constructor(campaign,difficulty='normal',scenarioId=null,seed=null) {
    super(campaign,difficulty,scenarioId,seed);
    // Arbejd med missionens egen udgave af kortet og målet – ikke MAPS globalt.
    this.layout={...this.layout,extract:{...this.layout.extract}};
    this.fog.layout=this.layout;
    if(this.mission.control)this.mission.control={...this.mission.control,rounds:TURN_RULES.controlRounds};
    this.round=1;
    this.phase=PHASES.PLAN;
    this.phaseElapsed=0;
    this.plans=new Map();          // officer.id -> den senest valgte primære ordre
    this.supportPlans=new Map();   // officer.id -> én planlagt specialevne eller medkit
    this.controlRounds=0;
    this.controlRoundValid=false;
    this.blackoutUntil=0;
    this.script=missionEventFor(this.mission);
    this.eventTriggered=false;
    this.eventNotice={title:'Mission briefing',detail:this.mission.lead+' '+this.script.hint,round:0};
    this.eventHistory=[];
    if(this.mission.hostageScene)this.onDialogueSurrender=()=>{
      if(this.eventTriggered||this.result)return;
      this.eventTriggered=true;
      this.eventNotice={title:'Hostage release',detail:applyMissionEvent(this,this.script),round:this.round};
      this.eventHistory.push({...this.eventNotice});this.report(this.eventNotice.detail);
    };
    this.report('Round 1 · Plan your officers’ orders, then execute your turn.');
  }

  /** Bankens talsperson kan kontaktes, selv om kortets kontakter er skjult. */
  get bankDialogueContact() {
    const contact = this.enemies[0];
    return this.mission.hostageScene && contact?.state === 'hostile' ? contact : null;
  }

  /** Talspersonen kan kontaktes uden syn; øvrige mistænkte skal være synlige. */
  dialogueContact(contactId=null) {
    if(!this.mission.hostageScene) return null;
    if(contactId===null) return this.bankDialogueContact;
    const contact=this.enemies.find(e=>e.id===contactId && e.state==='hostile');
    return contact && (contact===this.bankDialogueContact || this.visibleToSquad(contact)) ? contact : null;
  }
  getDialogueOffer(contactId=null) {
    if(!this.planning) return null;
    return bankDialogueOffer(this,this.dialogueContact(contactId));
  }

  get planning(){return this.phase===PHASES.PLAN&&!this.result}
  get phaseDuration(){return this.phase===PHASES.PLAYER?TURN_RULES.playerSeconds:this.phase===PHASES.ENEMY?TURN_RULES.enemySeconds:0}
  get phaseRemaining(){return Math.max(0,this.phaseDuration-this.phaseElapsed)}
  get blackout(){return !!this.blackoutUntil&&this.round<this.blackoutUntil}
  officerSight(unit){return super.officerSight(unit)*(this.blackout?.65:1)}
  sightRange(enemy,unit=null){return super.sightRange(enemy,unit)*(this.blackout?.75:1)}

  /** Spillerens ordre køres først, når Execute Turn trykkes. Seneste ordre erstatter den tidligere. */
  order(unitId,type,target,requireSight=false) {
    if(!this.planning)return false;
    const u=this.units.find(u=>u.id===unitId&&u.hp>0);
    if(!u)return false;
    if(type==='move'&&(!target||!isWalkable(target.x,target.y,this.layout)))return false;
    if(type==='cover'){
      target=target?this.layout.coverCells.find(p=>p.x===target.x&&p.y===target.y):this.nearestCover(u,[],requireSight);
      if(!target||requireSight&&!this.fog.state(target.x,target.y)){this.report('No known reachable cover available.');return false}
    }
    if(['engage','arrest','negotiate'].includes(type)){
      const e=this.enemies.find(e=>e.id===target&&!resolved(e));
      if(!e||requireSight&&!this.visibleToSquad(e)||type==='negotiate'&&e.state!=='hostile')return false;
      if(this.mission.hostageScene&&type==='arrest'&&e.state==='hostile'){this.report('Arrest refused. Suspect must surrender first.');return false}
      if(type==='engage'&&protectedContact(this,e)){this.report('Protected contact: use dialogue.');return false}
    }
    if(type==='rescue'){
      const c=this.civilians.find(c=>c.id===target&&['hostage','evacuating'].includes(c.state));
      if(!c||requireSight&&!this.visibleToSquad(c)&&c.state!=='evacuating')return false;
    }
    let doorPreview=null;
    if(type==='door'){
      const d=doorById(this.layout,target?.id);if(!d||typeof target.open!=='boolean'||requireSight&&!d.cells.some(p=>this.fog.state(p.x,p.y)>0))return false;
      const a=this.doorApproach(u,d);if(!a)return false;doorPreview=a.path;
    }
    if(type==='bank-dialogue') {
      const contact=this.dialogueContact(target?.contactId??null);
      const offer=bankDialogueOffer(this,contact);
      if(!offer||!offer.options.some(item=>item.id===target?.optionId)) return false;
      for(const [id,plan] of this.plans) {
        if(id!==unitId && plan.type==='bank-dialogue') {
          this.report('Bank dialogue is already assigned to another officer.');
          return false;
        }
      }
      target={contactId:contact.id,optionId:target.optionId};
      requireSight=false;
    }
    if(type==='respond'){
      if(!this.mission.hostageScene||this.negotiationState==='calm')return false;
      // Only one officer may plan a response in each round.
      for(const [id,plan] of this.plans){
        if(id!==unitId&&plan.type==='respond')return false;
      }
    }
    if(!['move','cover','hold','engage','arrest','negotiate','rescue','door','respond','bank-dialogue'].includes(type))return false;
    const preview=doorPreview??(['move','cover'].includes(type)?findPath({x:Math.floor(u.x),y:Math.floor(u.y)},target,this.layout):[]);
    this.plans.set(unitId,{type,target:typeof target==='object'&&target!==null?{...target}:target,requireSight,preview});
    this.report(u.officer.name+' · '+type+' order planned.');
    return true;
  }
  groupOrder(type,target,requireSight=false){
    return this.planning&&super.groupOrder(type,target,requireSight);
  }
  setSprint(unitId,on){return this.planning&&super.setSprint(unitId,on)}
  skill(unitId){
    const u=this.units.find(u=>u.id===unitId&&u.hp>0);
    if(!this.planning||!u||u.skillAt>this.time)return false;
    if(this.supportPlans.get(unitId)==='skill')this.supportPlans.delete(unitId);
    else this.supportPlans.set(unitId,'skill');
    return true;
  }
  useKit(unitId){
    const u=this.units.find(u=>u.id===unitId&&u.hp>0);
    if(!this.planning||!u||!u.modifiers.medkit||u.kitUsed||u.hp>=u.maxHp)return false;
    if(this.supportPlans.get(unitId)==='kit')this.supportPlans.delete(unitId);
    else this.supportPlans.set(unitId,'kit');
    return true;
  }

  /** Kaldes fra HUD eller T-tasten. Aktiverer højst én hovedordre og én støttehandling pr. officer. */
  commitTurn() {
    if(!this.planning)return false;
    this.phase=PHASES.PLAYER;
    this.phaseElapsed=0;
    // Dialogen afregnes én gang før støttehandlingerne i denne tur.
    const caller=this.units.find(u=>u.hp>0 && this.plans.get(u.id)?.type==='bank-dialogue');
    if(caller) {
      const choice=this.plans.get(caller.id).target;
      super.order(caller.id,'hold');
      const contact=this.dialogueContact(choice.contactId);
      if(contact) executeBankDialogue(this,contact,caller,choice.optionId);
    }
    for(const u of this.units){
      if(u.hp<=0)continue;
      const p=this.plans.get(u.id);
      if(p?.type==='respond'){super.order(u.id,'hold');respondToDemand(this,u)}
      else if(p&&p.type!=='bank-dialogue')super.order(u.id,p.type,p.target,p.requireSight);
      const support=this.supportPlans.get(u.id);
      if(support==='skill')super.skill(u.id);
      else if(support==='kit')super.useKit(u.id);
    }
    this.plans.clear();
    this.supportPlans.clear();
    this.report('Round '+this.round+' · PLAYER TURN — orders executing.');
    return true;
  }

  /** Giver UI et tydeligt navn på planlagt eller fortsat ordre. */
  orderLabel(unit) {
    const plan=this.plans.get(unit.id),support=this.supportPlans.get(unit.id);
    const active=plan?.type==='door'?(plan.target.open?'open door':'close door'):unit.order?.type==='door'&&!plan?(unit.order.open?'open door':'close door'):plan?.type||unit.order?.type||(unit.inCover?'cover':'hold');
    return (plan?'Planned: ':this.planning?'Continue: ':'')+(active==='bank-dialogue'?'bank dialogue':active)+(support?' + '+support:'');
  }

  controlStatus(){
    const control=this.mission.control;
    if(!control)return;
    const point={x:control.x+.5,y:control.y+.5};
    const inside=this.units.some(u=>u.hp>0&&distance(u,point)<=control.radius);
    const contested=this.enemies.some(e=>e.state==='hostile'&&distance(e,point)<=control.radius);
    this.controlState=contested?'contested':inside?'holding':'unoccupied';
    if(!inside||contested){this.controlRoundValid=false;this.controlRounds=0}
  }

  get objective(){
    if(this.mission.goal==='control')return {title:'Hold objective zone',detail:this.controlRounds+' / '+TURN_RULES.controlRounds+' enemy turns · '+this.controlState,progress:this.controlRounds/TURN_RULES.controlRounds};
    const goal=super.objective;
    // Den nye civil tæller straks med i alle kampagne- og warrant-mål.
    return goal;
  }

  /** Basismål bevares, men Square Control afregnes i runder i stedet for sekunder. */
  evaluate(dt){
    if(this.result)return;
    if(this.mission.goal!=='control'){super.evaluate(dt);return}
    if(this.stats.officers===0){this.result='failure';this.failureReason='All officers incapacitated.';this.report(this.failureReason);return}
    this.controlStatus();
  }

  startEnemyTurn(){
    this.phase=PHASES.ENEMY;
    this.phaseElapsed=0;
    this.controlStatus();
    this.controlRoundValid=this.mission.goal==='control'&&this.controlState==='holding';
    this.report('Round '+this.round+' · ENEMY TURN — officers hold position.');
  }

  startNextRound(){
    if(this.result||evaluateCriticalThreat(this))return;
    if(this.mission.goal==='control'&&this.controlRoundValid&&this.controlState==='holding'){
      this.controlRounds++;
      this.controlTime=this.controlRounds;
      if(this.controlRounds>=TURN_RULES.controlRounds){this.result='success';this.report('Control zone secured for three complete enemy turns.');return}
    }
    this.round++;
    this.dialogueOffers?.clear();
    this.phase=PHASES.PLAN;
    this.phaseElapsed=0;
    this.events=[];
    if(this.blackoutUntil&&this.round===this.blackoutUntil){
      this.eventNotice={title:this.layout.terrain==='woodland'?'Fog lifted':'Power restored',detail:'Normal visibility restored.',round:this.round};
      this.eventHistory.push({...this.eventNotice});
      this.report(this.eventNotice.detail);
    }else if(!this.eventTriggered&&!this.mission.hostageScene&&this.round>=this.script.round){
      this.eventTriggered=true;
      this.eventNotice={title:this.script.title,detail:eventContext(this.mission.id)+' '+applyMissionEvent(this,this.script),round:this.round};
      const changed=reactToStoryEvent(this,this.script);
      if(changed)this.eventNotice.detail+=' Opposition morale and decision profiles have changed.';
      this.eventHistory.push({...this.eventNotice});
      this.report(this.eventNotice.detail);
    }else this.report('Round '+this.round+' · Plan or continue orders.');
    this.fog.update(this);
    this.evaluate(0);
  }

  /** Den afgørende regel: kun DEN aktuelle sides tick-metode kaldes. */
  tick(dt){
    if(this.result||this.planning)return;
    let remaining=Math.max(0,Math.min(.1,Number(dt)||0));
    while(remaining>1e-8&&!this.result&&!this.planning){
      const step=Math.min(remaining,this.phaseRemaining);
      if(step<=1e-8)break;
      remaining-=step;
      this.time+=step;
      this.phaseElapsed+=step;
      this.events.forEach(e=>e.ttl-=step);
      this.events=this.events.filter(e=>e.ttl>0);
      if(this.phase===PHASES.PLAYER){
        for(const u of this.units)this.unitTick(u,step);
        for(const c of this.civilians)this.civilianTick(c,step);
      }else if(this.phase===PHASES.ENEMY){
        for(const e of this.enemies)this.enemyTick(e,step);
      }
      for(const u of this.units)u.detected=this.enemies.some(e=>this.canDetect(e,u));
      this.trainRecon();
      if(this.time-this.lastFog>=.20){this.lastFog=this.time;this.fog.update(this)}
      this.evaluate(step);
      if(!this.result&&this.phaseRemaining<=1e-7){
        this.fog.update(this);
        if(this.phase===PHASES.PLAYER)this.startEnemyTurn();
        else this.startNextRound();
      }
    }
  }
}
