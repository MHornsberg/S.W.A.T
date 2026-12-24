/** SCENARIE MODE: individuelle missioner, særskilt hold, mål og rekorder. */
// Original, standalone scenario definitions. A scenario never reads or mutates
// the player's campaign roster, XP, inventory, currency or save file.
import {Officer,DIFFICULTIES,difficultyKey} from './model.js';
import {missions} from './scenarios/index.js';
export const SCENARIOS=missions;
/** Byg et scenarieobjekt til en bestemt sværhedsgrad. */
export function scenarioFor(id,difficulty='normal'){
  const scenario=SCENARIOS.find(s=>s.id===id);if(!scenario)return null;
  const key=difficultyKey(difficulty),d=DIFFICULTIES[key];
  return {...scenario,level:scenario.threat,enemyCount:scenario.enemies+(scenario.goal==='hostage'?Math.min(1,d.extra):d.extra),civilianCount:scenario.civilians,difficulty:d,difficultyKey:key}
}
/** Opret et midlertidigt hold, adskilt fra kampagnens politistyrke. */
export function createScenarioTeam(scenario){
  // Hvert scenarie har fem betjente. Tilføj ledige specialiseringer til de oprindelige hold.
  const team=[...scenario.team];
  for(let role=0;team.length<5;role++)if(!team.some(s=>s.role===role))team.push({role,items:role===2?['medkit']:[]});
  return {level:scenario.threat,roster:team.map((entry,i)=>{
    const o=new Officer(i+1,0,entry.items);o.skill=entry.role;
    for(const id of entry.items)o.equip(id);return o
  })};
}
/** Formatér sekunder til minutter og sekunder til UI. */
export function formatTime(seconds){if(!Number.isFinite(seconds))return '—';const total=Math.floor(Math.max(0,seconds));return Math.floor(total/60)+':'+String(total%60).padStart(2,'0')}
/** Klasse for separate rekorder pr. scenarie og sværhedsgrad. */
export class ScenarioRecords {
  static key='tactical-command-scenarios-v3';
  /** Initialisér rekordopslag fra gemte data. */
  constructor(records={}){this.records=records&&typeof records==='object'&&!Array.isArray(records)?records:{}}
  /** Find en enkelt rekord. */
  get(id,difficulty){const r=this.records[id+'@'+difficultyKey(difficulty)];return r&&Number.isInteger(r.attempts)?r:null}
  /** Validér et resultat og opdatér bedste score/tid samt antal forsøg. */
  submit(id,difficulty,result){
    if(!scenarioFor(id,difficulty)||!result||!['success','failure'].includes(result.outcome)||!Number.isFinite(result.seconds)||result.seconds<0||!Number.isFinite(result.score)||result.score<0)return null;
    const k=id+'@'+difficultyKey(difficulty),previous=this.get(id,difficulty)||{attempts:0,wins:0,bestTime:null,bestScore:0};
    const r={...previous,attempts:previous.attempts+1};
    if(result.outcome==='success'){r.wins++;r.bestTime=Math.min(previous.bestTime??Infinity,Math.max(0,result.seconds));r.bestScore=Math.max(previous.bestScore||0,result.score||0)}
    this.records[k]=r;return r
  }
  /** Hent scenarierekorder fra lokal browserlagring. */
  static load(){try{return new ScenarioRecords(JSON.parse(localStorage.getItem(this.key)))}catch{return new ScenarioRecords()}}
  /** Gem scenarierekorder separat fra kampagnen. */
  save(){try{localStorage.setItem(ScenarioRecords.key,JSON.stringify(this.records));return true}catch{return false}}
}
/** Beregn fiktiv score efter gennemført scenarie. */
export function scenarioScore(sim){
  if(sim.result!=='success')return 0;const s=sim.stats;
  return Math.max(100,Math.round(600+s.arrested*100+s.safe*150+s.officers*80+(sim.mission.goal==='warrant'?200:0)+(sim.quality?.quality||0)*6))
}
