import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,DIFFICULTIES} from '../dist/src/model.js';
import {SCENARIOS,scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
import {TurnMissionSimulation} from '../dist/src/turns.js';
import {MAPS,isWalkable,findPath} from '../dist/src/world.js';
import {distance,insideIncident,protectedContact,damageSummary} from '../dist/src/operations.js';
test('every campaign chapter and scenario opens with three SWAT phases and starts outside enemy detection',()=>{
 for(const key of Object.keys(DIFFICULTIES)){
  const sims=[...Array.from({length:12},(_,i)=>new TurnMissionSimulation(new Campaign(i+1),key)),...SCENARIOS.map(s=>new TurnMissionSimulation(createScenarioTeam(s),key,s.id))];
  for(const sim of sims){
    assert.deepEqual(sim.opening.map(p=>p.phase),['briefing','arrival','ready']);assert.ok(sim.opening.every(p=>p.text&&p.duration>0));
    assert.equal(sim.units.length,5);assert.equal(sim.planning,true);
    for(const e of sim.enemies)for(const u of sim.units){assert.ok(distance(e,u)>=8);assert.equal(sim.canDetect(e,u),false)}
    assert.equal(new Set(sim.enemies.map(e=>e.x+','+e.y)).size,sim.enemies.length);
  }
 }
});
test('every cover marker is adjacent to a real blocking object',()=>{
 for(const m of MAPS)for(const c of m.coverCells){assert.ok(c.sources.length);assert.ok(isWalkable(c.x,c.y,m));assert.ok(c.sources.every(b=>m.buildings.includes(b)))}
});
test('bank contains its hostages and suspects, both entrances are connected, and five officers outside have individually queued orders',()=>{
 const m=scenarioFor('bank-hostages','normal'),sim=new TurnMissionSimulation(createScenarioTeam(m),'normal',m.id);
 assert.equal(sim.enemies.length,6);assert.equal(sim.civilians.length,15);
 assert.ok([...sim.enemies,...sim.civilians].every(e=>insideIncident(sim.layout,e)));
 assert.ok(sim.units.every(u=>!insideIncident(sim.layout,u)));
 for(const entry of sim.layout.entrances)assert.ok(findPath(sim.layout.spawn,entry,sim.layout).length);
 assert.ok(sim.order(sim.units[0].id,'move',sim.layout.entrances[0]));assert.ok(sim.order(sim.units[1].id,'move',sim.layout.entrances[1]));
 assert.ok(sim.commitTurn());assert.equal(sim.units[0].order.type,'move');assert.equal(sim.units[1].order.type,'move');
});
test('protected bank contacts cannot receive harmful orders and injury remains counted after healing',()=>{
 const m=scenarioFor('bank-hostages','normal'),sim=new TurnMissionSimulation(createScenarioTeam(m),'normal',m.id),u=sim.units[0],enemy=sim.enemies[0];
 assert.ok(protectedContact(sim,enemy));assert.equal(sim.order(u.id,'engage',enemy.id),false);assert.equal(sim.fire(enemy,u),false);assert.ok(sim.order(u.id,'negotiate',enemy.id));
 const before=damageSummary(sim);sim.enemyHit(enemy,u);const injury=damageSummary(sim);assert.ok(injury.damage>before.damage);u.hp=u.maxHp;assert.equal(damageSummary(sim).damage,injury.damage);
});
test('bank holds fifteen distinct hostages, release is tied to suspect surrender, no solo escape',()=>{
 const m=scenarioFor('bank-hostages'),sim=new TurnMissionSimulation(createScenarioTeam(m),'normal',m.id),u=sim.units[0];
 assert.equal(sim.civilians.length,15);
 assert.equal(new Set(sim.civilians.map(c=>c.x+','+c.y)).size,15);
 for(const c of sim.civilians){assert.equal(sim.hostageStatus(c),'held');assert.ok(isWalkable(Math.floor(c.x),Math.floor(c.y),sim.layout));assert.ok(sim.activeGuard(c));assert.equal(sim.beginEscort(u,c),false)}
 const guard=sim.enemies[0],group=sim.civilians.filter(c=>c.guardId===guard.id);
 sim.surrender(guard,u,'negotiation');
 assert.ok(group.length>1);assert.ok(group.every(c=>sim.hostageStatus(c)==='released'));
 for(const c of group){const origin={x:c.x,y:c.y};sim.civilianTick(c,4);assert.deepEqual({x:c.x,y:c.y},origin)}
 assert.equal(sim.stats.safe,0);assert.equal(sim.beginEscort(u,group[0]),true);assert.equal(sim.hostageStatus(group[0]),'escorted');
});
test('bank dialogue event releases one guarded hostage, not an automatic evacuation',async()=>{
 const {applyMissionEvent}=await import('../dist/src/mission-events.js');
 const m=scenarioFor('bank-hostages'),sim=new TurnMissionSimulation(createScenarioTeam(m),'normal',m.id);
 assert.equal(m.event.id,'hostage-release');
 applyMissionEvent(sim,m.event);
 assert.equal(sim.civilians.filter(c=>sim.hostageStatus(c)==='held').length,14);
 assert.equal(sim.civilians.filter(c=>sim.hostageStatus(c)==='released').length,1);
 assert.equal(sim.stats.safe,0);
});
test('bank arrest cannot force hostile surrender, dialogue is limited per round and specialist has advantage',()=>{
 const m=scenarioFor('bank-hostages'),sim=new TurnMissionSimulation(createScenarioTeam(m),'normal',m.id),e=sim.enemies[0],u=sim.units[0],specialist=sim.units[1];
 assert.equal(sim.order(u.id,'arrest',e.id),false);
 const before=e.resolve;
 assert.equal(sim.persuade(e,u,1000),true);
 assert.equal(e.state,'hostile');assert.ok(e.resolve<before);
 const after=e.resolve;
 assert.equal(sim.persuade(e,specialist,1000),false);
 assert.equal(e.resolve,after);
 sim.round++;
 assert.equal(sim.persuade(e,specialist,1000),true);
 assert.ok(after-e.resolve>before-after);
 assert.equal(sim.order(u.id,'arrest',e.id),false);
 while(e.state==='hostile'){sim.round++;sim.persuade(e,specialist,1000)}
 assert.ok(sim.order(u.id,'arrest',e.id));
});
test('fog hides actual locations but never removes the fifteen civilians from the simulation',()=>{
 const m=scenarioFor('bank-hostages'),sim=new TurnMissionSimulation(createScenarioTeam(m),'normal',m.id);
 assert.equal(sim.stats.civilians,15);
 assert.ok(sim.civilians.some(c=>!sim.visibleToSquad(c)));
 sim.fogEnabled=false;
 assert.equal(sim.civilians.filter(c=>sim.visibleToSquad(c)).length,15);
});
