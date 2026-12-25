import {LEVEL_THRESHOLDS} from './career.js';
import {CHAPTERS,storyContext,restoreStory} from './story.js';
import {normalizeSettings} from './settings.js';
import {courseFor,trainingPrice,restoreTraining,trainingBonuses} from './training.js';
/** DATA OG VEDVARENDE SPILMODEL: politibetjente, udstyr, XP, kampagne og gemte spil. */
// The campaign is independent of the renderer. It can be tested using Node.
/** Specialiseringer og individuelle specialevner; en betjents skill peger på en plads i dette array. */
export const SKILLS = [
  {name:'Patrol Officer',ability:'Protective shield',description:'Reduces damage for 6 seconds',speed:2.5,color:0x9ec9e9},
  {name:'Negotiator',ability:'Persuade',description:'Reduces resolve of nearby suspects',speed:2.3,color:0xe8c579},
  {name:'Medic',ability:'First aid',description:'Restores health to nearby officers',speed:2.4,color:0xed9c93},
  {name:'Recon Officer',ability:'Focus',description:'Faster movement and attacks for 7 seconds',speed:3.1,color:0x99d9b8},
  {name:'Technical Specialist',ability:'Disrupt',description:'Temporarily slows nearby hostile suspects',speed:2.3,color:0xc2aaf2},
  {name:'Support Officer',ability:'Team shield',description:'Reduces damage for nearby officers',speed:2.2,color:0xd9e8a3}
];
/** Spilbalance for sværhedsgrad: ændrer modstandernes tal og stats. */
export const DIFFICULTIES={
  rookie:{label:'Rookie',description:'Beginner friendly · slower responses and forgiving opponents',damage:.60,health:.80,extra:0,speed:.82,decision:3.0,memory:2.5,variety:.18},
  novice:{label:'Novice',description:'Learning level · more frequent reactions',damage:.80,health:.90,extra:0,speed:.92,decision:2.4,memory:3.5,variety:.30},
  normal:{label:'Normal',description:'Balanced opponents with adaptive behaviour',damage:1,health:1,extra:0,speed:1,decision:1.9,memory:4.5,variety:.48},
  hard:{label:'Hard',description:'Faster decisions and tougher opponents',damage:1.22,health:1.10,extra:1,speed:1.10,decision:1.45,memory:5.5,variety:.62},
  svaer:{label:'Svær',description:'Challenging opposition with more frequent changes of behaviour',damage:1.43,health:1.20,extra:2,speed:1.19,decision:1.15,memory:6.5,variety:.76},
  elite:{label:'Elite',description:'Highest challenge · persistent and responsive opponents',damage:1.65,health:1.30,extra:3,speed:1.28,decision:.9,memory:8,variety:.88}
};
/** Migrer tidligere indstillinger uden at vise gamle sværhedsgrader i menuerne. */
export function difficultyKey(key){
  const aliases={recruit:'rookie',tactical:'normal',expert:'hard'};
  return Object.hasOwn(aliases,key)?aliases[key]:Object.hasOwn(DIFFICULTIES,key)?key:'normal';
}
// Each officer owns and equips their own four-slot loadout; weapon stats are fictional game balance, not real equipment specifications..
/** Item Store: kataloget over våben, uniformer, rustning og udstyr; her justeres pris og spilleværdier. */
import {ITEMS} from './gear.js';
export {ITEMS,TIERS,filterGear} from './gear.js';
/** De fire udstyrspladser, som hver betjent kan ændre uafhængigt. */
export const SLOTS=['weapon','uniform','armor','equipment'];
/** Standardudstyr til nye betjente. */
export const DEFAULT_LOADOUT={weapon:'patrol-sidearm',uniform:'uniform',armor:'vest',equipment:'radio'};
/** Find et item ved dets unikke id. */
export const itemFor=id=>ITEMS.find(i=>i.id===id);
/** Beregn kampagnens credits efter gennemførelse. */
export const missionReward=(level,stats={})=>300+Math.min(300,level*25)+Math.min(250,(stats.arrested||0)*35+(stats.safe||0)*30);
// Action XP is accrued separately from general officer XP. A track level
// increases every 100 XP, with bonuses capped at level 10.
/** Erfaringsområder for individuelle færdigheder. */
export const EXPERIENCE_TRACKS=[
  {id:'combat',name:'Combat',description:'Hits, neutralizations and combat surrenders improve damage and accuracy.'},
  {id:'negotiation',name:'Negotiation',description:'De-escalation, surrender and arrests improve persuasion.'},
  {id:'civilian',name:'Civilian protection',description:'Safe evacuations improve escort speed.'},
  {id:'fitness',name:'Fitness',description:'Movement and sprinting improve stamina and recovery.'},
  {id:'support',name:'Team support',description:'Effective aid and protection improve healing.'},
  {id:'recon',name:'Recon',description:'Spotting distinct contacts improves sight radius.'}
];
/** Tællere for betjentens tjenestestatistik. */
export const SERVICE_FIELDS=['neutralized','arrests','negotiations','hostageNegotiations','civiliansRescued','shots','hits'];
/** Opret nye, uafhængige tjenestetællere. */
export const emptyService=()=>Object.fromEntries(SERVICE_FIELDS.map(id=>[id,0]));
/** Opret nye, uafhængige XP-felter. */
export const emptyExperience=()=>Object.fromEntries(EXPERIENCE_TRACKS.map(t=>[t.id,0]));
/** Omsæt optjent XP til træningsniveau. */
export const trackLevel=xp=>Math.min(10,1+Math.floor(Math.max(0,xp)/100));
/** Summér XP på tværs af træningsområder. */
export const experienceTotal=experience=>EXPERIENCE_TRACKS.reduce((n,t)=>n+(Number.isFinite(experience?.[t.id])?Math.max(0,Math.floor(experience[t.id])):0),0);
/**
 * Valider brugerdefinerede navne. Unicode understøtter bl.a. Æ, Ø og Å.
 * Afviser markering/HTML, kontroltegn og tomme navne i både UI og savefil.
 */
export function normalizeOfficerName(value){
  if(typeof value!=='string')return null;
  const name=value.normalize('NFC').trim().replace(/ +/g,' ');
  if(!name||[...name].length>28||!/[\p{L}]/u.test(name)||! /^[\p{L}\p{M}\p{N} .’'\-]+$/u.test(name))return null;
  return name;
}
const NAMES=['Morgan','Reed','Chen','Hayes','Brooks','Rivera','Ellis','Blake','Singh','Carter'];
// Fictional campaign rank ladder; follows the creator's chosen order.
/** Rangstige i rækkefølge fra første til sidste rang. */
export const RANKS=['Rookie','Patrol','Officer','Trainee','Sergeant','Master Chief','Lieutenant','Captain','Major','Commander','Deputy Chief','Chief','Commissioner'];
/** Find rang ved niveau; beskytter mod indeks uden for arrayet. */
export const rankForLevel=level=>RANKS[Math.max(0,Math.min(RANKS.length-1,Math.floor(level)-1))]||RANKS[0];
/** Klasse: én vedvarende, individuel betjent og vedkommendes udstyr/erfaring. */
export class Officer {
  /** Initialiser klassens egne data; se parametrene for den konkrete klasse. */
  constructor(id,xp=0,inventory=[],loadout={},experience={},service={},missionsCompleted=0,name,training={}){
    this.training=restoreTraining(training);this.id=id;this.name=normalizeOfficerName(name)??NAMES[(id-1)%NAMES.length];this.skill=(id-1)%SKILLS.length;this.xp=xp;this.missionsCompleted=Number.isSafeInteger(missionsCompleted)&&missionsCompleted>=0?missionsCompleted:0;this.experience=emptyExperience();for(const t of EXPERIENCE_TRACKS){const n=experience?.[t.id];if(Number.isSafeInteger(n)&&n>=0)this.experience[t.id]=n}
    this.service=emptyService();for(const id of SERVICE_FIELDS){const n=service?.[id];if(Number.isSafeInteger(n)&&n>=0)this.service[id]=n}
    const validInventory=Array.isArray(inventory)?inventory.filter(id=>itemFor(id)):[];
    this.inventory=[...new Set([...Object.values(DEFAULT_LOADOUT),...validInventory])];
    this.loadout={...DEFAULT_LOADOUT};for(const slot of SLOTS){const item=itemFor(loadout?.[slot]);if(item?.slot===slot&&this.inventory.includes(item.id))this.loadout[slot]=item.id}
  }
  /** Ændr kun navnet; id, rang, XP og loadout forbliver uændrede. */
  rename(value){const name=normalizeOfficerName(value);if(!name)return false;this.name=name;return true}
  /** Fælles karriererang; individuel erfaring og træning er separate. */
  get rankLevel(){return Math.max(1,Math.min(LEVEL_THRESHOLDS.length,this.careerLevel||1))}
  /** Beregn aktuel rang uden at gemme et ekstra tekstfelt. */
  get rank(){return rankForLevel(this.rankLevel)}
  /** Find næste rang, eller null ved øverste rang. */
  get nextRank(){return this.rankLevel<LEVEL_THRESHOLDS.length?rankForLevel(this.rankLevel+1):null}
  /** Find specialiseringen fra SKILLS. */
  get specialization(){return SKILLS[this.skill]}
  /** Oversæt loadout-id'er til de faktiske item-objekter. */
  get gear(){return Object.fromEntries(SLOTS.map(slot=>[slot,itemFor(this.loadout[slot])]))}
  /** Beregn alle individuelle træningsniveauer. */
  get mastery(){return Object.fromEntries(EXPERIENCE_TRACKS.map(t=>[t.id,trackLevel(this.experience[t.id])]))}
  /** Saml basisstats og udstyrets bonusser til HP, hastighed, præcision, stamina m.m. */
  get modifiers(){
    const m=this.mastery,g=this.gear,t=trainingBonuses(this.training);
    const base={concealment:1,damage:1,speed:1,vision:0,resolveBonus:0,medkit:false,maxHealth:100,...g.uniform.stats,...g.armor.stats,...g.equipment.stats,...g.weapon.stats};
    return {...base,weaponDamage:Math.round(base.weaponDamage*(1+(m.combat-1)*.025)),accuracy:Math.min(.99,base.accuracy+(m.combat-1)*.012+t.accuracy),speed:base.speed*base.weaponMobility*(1+t.speed),damage:base.damage*(1-t.protection),vision:base.vision+(m.recon-1)*.22,negotiationBonus:(m.negotiation-1)*.08+t.negotiation,escortBonus:(m.civilian-1)*.09+t.escort,maxStamina:100+(m.fitness-1)*5+t.stamina,staminaDrain:Math.max(.7,1-(m.fitness-1)*.035),staminaRecovery:1+(m.fitness-1)*.06+t.recovery,healingBonus:(m.support-1)*.06+t.support}
  }
  /** Overfør missionens optjente XP til betjentens permanente data. */
  applyExperience(gains){let total=0;for(const t of EXPERIENCE_TRACKS){const n=gains?.[t.id];if(Number.isSafeInteger(n)&&n>0){this.experience[t.id]+=n;total+=n}}this.xp+=total;return total}
  /** Overfør missionens tjenestetællere til permanent historik. */
  applyService(counters){for(const id of SERVICE_FIELDS){const n=counters?.[id];if(Number.isSafeInteger(n)&&n>0)this.service[id]+=n}}
  /** Brug kun udstyr, som betjenten ejer, og udskift den relevante slot. */
  equip(itemId){const item=itemFor(itemId);if(!item||!this.inventory.includes(itemId))return false;this.loadout[item.slot]=itemId;return true}
  /** Konvertér klassens data til et almindeligt JSON-objekt til savefilen. */
  toJSON(){return {id:this.id,name:this.name,training:{...this.training},xp:this.xp,missionsCompleted:this.missionsCompleted,inventory:[...this.inventory],loadout:{...this.loadout},experience:{...this.experience},service:{...this.service}}}
}
/** Klasse: holder kampagneniveau, credits og den samlede politistyrke. */
export class Campaign {
  /** Initialiser klassens egne data; se parametrene for den konkrete klasse. */
  constructor(level=1,roster=Array.from({length:5},(_,i)=>new Officer(i+1)),credits=500,storyHistory=[]){this.level=level;this.roster=roster;this.credits=credits;this.storyHistory=restoreStory(storyHistory,level);this.setCareerLevel(1)}
  get chapterIndex(){return this.level}
  /** Karriererang kommer fra den fælles profil, aldrig fra historiekapitlet. */
  setCareerLevel(level){this.careerLevel=Math.max(1,Math.min(LEVEL_THRESHOLDS.length,Math.floor(level)||1));this.roster.forEach(o=>o.careerLevel=this.careerLevel)}
  get completed(){return this.level>CHAPTERS.length}
  get currentMission(){return CHAPTERS[Math.min(this.level,CHAPTERS.length)-1]}
  /** Beregn aktuel rang uden at gemme et ekstra tekstfelt. */
  get rank(){return rankForLevel(this.careerLevel)}
  /** Find næste rang, eller null ved øverste rang. */
  get nextRank(){return this.careerLevel<LEVEL_THRESHOLDS.length?rankForLevel(this.careerLevel+1):null}
  /** Udbetal kampagnebelønning, overfør XP og fortsæt historien; ingen automatisk rangstigning. */
  promote(stats={},actionExperience={},missionService={}){if(this.completed)return this.rank;this.storyHistory.push({chapter:this.level,...Object.fromEntries(['arrested','safe','neutralized','officers'].map(k=>[k,Number.isSafeInteger(stats[k])&&stats[k]>=0?stats[k]:0]))});this.credits+=missionReward(this.level,stats);this.roster.forEach(o=>{o.applyExperience(actionExperience[o.id]);o.applyService(missionService[o.id]);o.xp+=100;o.missionsCompleted++});this.level++;return this.rank}
  /** Kontrollér ejerskab og credits; køb og aktivér udstyr til én bestemt betjent. */
  buyAndEquip(officerId,itemId){
    const officer=this.roster.find(o=>o.id===officerId),item=itemFor(itemId);if(!officer||!item)return {ok:false,reason:'Invalid officer or item.'};
    if(officer.inventory.includes(itemId)){officer.equip(itemId);return {ok:true,spent:0}}
    if(this.credits<item.price)return {ok:false,reason:'Not enough credits.'};
    this.credits-=item.price;officer.inventory.push(itemId);officer.equip(itemId);return {ok:true,spent:item.price};
  }
  /** Køb næste træningsniveau til én betjent. Ingen ændring ved afvist køb. */
  train(officerId,courseId){
    const officer=this.roster.find(o=>o.id===officerId),course=courseFor(courseId);
    if(!officer||!course)return {ok:false,reason:'Invalid officer or school.'};
    const level=officer.training[courseId],price=trainingPrice(course,level);
    if(price===null)return {ok:false,reason:'Training complete.'};
    if(this.credits<price)return {ok:false,reason:'Not enough credits.'};
    this.credits-=price;officer.training[courseId]=level+1;
    return {ok:true,spent:price,level:level+1};
  }
  /** Konvertér klassens data til et almindeligt JSON-objekt til savefilen. */
  toJSON(){return {version:5,level:this.level,storyHistory:this.storyHistory.map(x=>({...x})),credits:this.credits,roster:this.roster.map(o=>o.toJSON())}}
  /** Validér gemt JSON og genskab Campaign- og Officer-instanser. */
  static restore(raw){
    if(!raw||![1,2,3,4,5].includes(raw.version)||!Number.isInteger(raw.level)||raw.level<1||!Array.isArray(raw.roster)||!raw.roster.length||raw.roster.some((o,i)=>!o||o.id!==i+1||!Number.isFinite(o.xp)||o.xp<0))return null;
    const credits=raw.version===1?500+(raw.level-1)*300:raw.credits;if(!Number.isSafeInteger(credits)||credits<0)return null;
    const roster=raw.roster.map(o=>new Officer(o.id,o.xp,o.inventory,o.loadout,o.experience,o.service,Number.isSafeInteger(o.missionsCompleted)&&o.missionsCompleted>=0?o.missionsCompleted:Math.max(0,raw.level-o.id),o.name,o.training));
    // Gamle savefiler med færre end fem suppleres; ingen eksisterende betjent slettes.
    while(roster.length<5)roster.push(new Officer(roster.length+1));
    return new Campaign(raw.level,roster,credits,raw.storyHistory);
  }
}
/** Grænseflade mellem spilmodellen og browserens localStorage. */
export class SaveManager {
  static key='tactical-command-v1';
  /** Indlæs og validér gemt kampagne; returnér null ved ugyldige data. */
  static load(){try{return Campaign.restore(JSON.parse(localStorage.getItem(this.key)))}catch{return null}}
  /** Gem kampagnen lokalt i browseren. */
  static save(campaign){try{localStorage.setItem(this.key,JSON.stringify(campaign));return true}catch{return false}}
  /** Indlæs brugerindstillinger med standardværdier. */
  static settings(){
    const defaults=normalizeSettings();
    try{const settings=normalizeSettings(JSON.parse(localStorage.getItem('tc-settings')));settings.difficulty=difficultyKey(settings.difficulty);settings.scenarioDifficulty=difficultyKey(settings.scenarioDifficulty);return settings}catch{return defaults}
  }
  /** Gem brugerindstillinger uden at ændre kampagne. */
  static saveSettings(settings){try{localStorage.setItem('tc-settings',JSON.stringify(settings))}catch{}}
}
/** Kampagnens fortælling og scenarier (defineret i story.js). */
export const MISSIONS=CHAPTERS;
/** Brug det konkrete kapitel; kun historiske saves efter finalen har ikke et næste kapitel. */
export function missionFor(level,difficulty='normal',history=[]){
  const key=difficultyKey(difficulty),d=DIFFICULTIES[key];
  const def=CHAPTERS[Math.max(0,Math.min(CHAPTERS.length-1,level-1))];
  return {...def,context:storyContext(history,level),enemyCount:Math.min(11,def.enemies+d.extra),civilianCount:def.civilians,difficulty:d,difficultyKey:key,level};
}
