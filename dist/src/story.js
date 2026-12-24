/**
 * STORY ENGINE – originale fiktive fortællinger og deres spillemæssige konsekvenser.
 * En kampagne har en fast, afsluttelig række kapitler med forskellige mål.
 * Historien kan ændre modstandernes abstrakte resolve og valg i state machine;
 * alle adfærdsmønstre er spilmekanik, ikke virkelige procedurer.
 * Standalone scenarier har hver deres egne historier i SCENARIO_STORIES.
 */
export const CAMPAIGN_TITLE='Operation Glass Harbor';
export const CAMPAIGN_PREMISE='A missing municipal investigator and a series of unexplained closures reveal a network of corruption in the fictional city of Ashport. Command a five-officer unit, safeguard its residents, and uncover who has been manipulating the city.';
import {missions as campaignMissions} from './campaign/index.js';
import {missions as standaloneMissions} from './scenarios/index.js';
export const CHAPTERS=campaignMissions;
export const SCENARIO_STORIES=Object.fromEntries(standaloneMissions.map(({id,story,lead,opposition,intent,outcome})=>[id,{story,lead,opposition,intent,outcome}]));
export const eventContext=id=>[...CHAPTERS,...standaloneMissions].find(m=>m.id===id)?.eventContext||'Dispatch reports a change in conditions.';
/** Giv en mission en tydelig status fra det forrige kapitels faktiske resultater. */
export function storyContext(history,level){
 const last=history?.find(entry=>entry.chapter===level-1);
 if(!last)return {resolveDelta:0,text:level===1?'Dispatch has opened a new investigation.':'The earlier operation is recorded as completed; no detailed testimony is available.'};
 if(last.arrested>0)return {resolveDelta:-12,text:'Previous arrests produced verified testimony. Opposition starts with 12 less resolve in this chapter.'};
 if(last.safe>0)return {resolveDelta:-6,text:'Rescued witnesses provided useful information. Opposition starts with 6 less resolve.'};
 return {resolveDelta:8,text:'The earlier operation provided no new testimony. Opposition starts with 8 more resolve.'};
}
/** Kun kendte, fuldførte kapitler og ikke-negative resultattal fra saves. */
export function restoreStory(raw,level){
 const seen=new Set(),out=[];
 for(const entry of Array.isArray(raw)?raw:[]){
  if(!Number.isInteger(entry?.chapter)||entry.chapter<1||entry.chapter>=level||entry.chapter>CHAPTERS.length||seen.has(entry.chapter))continue;
  const n=k=>Number.isSafeInteger(entry[k])&&entry[k]>=0?entry[k]:0;
  seen.add(entry.chapter);out.push({chapter:entry.chapter,arrested:n('arrested'),safe:n('safe'),neutralized:n('neutralized'),officers:n('officers')});
 }
 return out.sort((a,b)=>a.chapter-b.chapter);
}
