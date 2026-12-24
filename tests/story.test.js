import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTERS,SCENARIO_STORIES,storyContext,eventContext} from '../dist/src/story.js';
import {Campaign,missionFor} from '../dist/src/model.js';
import {SCENARIOS,scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
import {TurnMissionSimulation,PHASES} from '../dist/src/turns.js';
import {MAPS,isWalkable,findPath} from '../dist/src/world.js';

test('twelve distinct connected chapters have narratives and different actual objectives',()=>{
 assert.equal(CHAPTERS.length,12);assert.equal(new Set(CHAPTERS.map(c=>c.id)).size,12);
 assert.deepEqual(new Set(CHAPTERS.map(c=>c.goal)),new Set(['secure','rescue','warrant','control','lockdown']));
 for(let i=0;i<CHAPTERS.length;i++){
  const m=missionFor(i+1);assert.ok(m.story.length>90&&m.lead&&m.opposition&&m.outcome&&m.instructions.length>=3);
  assert.ok(eventContext(m.id).length>20);
  if(m.control){assert.ok(isWalkable(m.control.x,m.control.y,MAPS[m.mapIndex]));assert.ok(findPath(MAPS[m.mapIndex].spawn,m.control,MAPS[m.mapIndex]).length)}
  if(m.goal==='warrant')assert.equal(m.priorityId,1);
 }
});
test('past campaign actions affect next mission actual resolve, and persist',()=>{
 const arrested=new Campaign(),rescued=new Campaign(),none=new Campaign();
 arrested.promote({arrested:1,safe:1});rescued.promote({safe:1});none.promote({});
 for(const [c,delta] of [[arrested,-12],[rescued,-6],[none,8]]){
  const copy=Campaign.restore(JSON.parse(JSON.stringify(c)));assert.equal(copy.storyHistory.length,1);assert.equal(storyContext(copy.storyHistory,2).resolveDelta,delta);
  const sim=new TurnMissionSimulation(copy);assert.equal(sim.enemies[0].resolve,100+delta);assert.equal(sim.scenarioId,null);
 }
 assert.equal(new Campaign().storyHistory.length,0);
});
test('every standalone story is independent, its briefing and AI intent are propagated',()=>{
 const c=new Campaign();const saved=JSON.stringify(c);
 for(const s of SCENARIOS){const m=scenarioFor(s.id);assert.ok(SCENARIO_STORIES[s.id].story);assert.ok(m.lead&&m.opposition&&m.outcome);
  const sim=new TurnMissionSimulation(createScenarioTeam(m),'normal',s.id);assert.equal(sim.mission.story,m.story);
  assert.ok(sim.enemies.some(e=>e.brain.intent===m.intent));assert.equal(sim.scenarioId,s.id);}
 assert.equal(JSON.stringify(c),saved);
});
test('story event actually changes opposing resolve and intent in game state',()=>{
 const c=new Campaign();c.promote({arrested:1});
 const sim=new TurnMissionSimulation(c,'normal');const e=sim.enemies[0];assert.equal(e.brain.intent,'anxious');
 const before=e.resolve;
 // Hændelsen udløses ved overgang til runde 3, ikke i UI-koden.
 sim.round=2;sim.startNextRound();
 assert.equal(sim.round,3);assert.equal(e.resolve,before-12);assert.equal(e.brain.storyChanges,1);
 assert.ok(sim.eventNotice.detail.includes('factory employee'));assert.ok(sim.eventNotice.detail.includes('morale'));
});
test('campaign rescue success does not require resolving every suspect; warrant failure is enforced',()=>{
 const c=new Campaign();c.promote({safe:1});
 let sim=new TurnMissionSimulation(c);assert.equal(sim.mission.goal,'rescue');
 sim.civilians.forEach(v=>v.state='safe');sim.evaluate(0);assert.equal(sim.result,'success');assert.ok(sim.stats.hostile>0);
 const warrant=new Campaign(6);sim=new TurnMissionSimulation(warrant);assert.equal(sim.mission.goal,'warrant');
 sim.enemies[0].state='down';sim.evaluate(0);assert.equal(sim.result,'failure');
});
test('final chapter closes the campaign without repeating, preserving old saves',()=>{
 const c=new Campaign();
 for(let i=0;i<12;i++)c.promote({arrested:1,safe:1});
 assert.equal(c.completed,true);assert.equal(c.rank,'Commissioner');assert.equal(c.storyHistory.length,12);
 const previous=JSON.stringify(c);c.promote({arrested:99});assert.equal(JSON.stringify(c),previous);
 const old=Campaign.restore({version:4,level:6,credits:1250,roster:[{id:1,xp:500,inventory:['night-camo'],loadout:{uniform:'night-camo'},name:'Morten'}]});
 assert.equal(old.level,6);assert.equal(old.roster[0].name,'Morten');assert.equal(old.roster[0].loadout.uniform,'night-camo');assert.equal(old.credits,1250);
 assert.equal(old.storyHistory.length,0);assert.equal(old.currentMission.id,'broken-perimeter');
});
