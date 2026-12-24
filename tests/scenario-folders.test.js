import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENARIOS,scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
import {CHAPTERS} from '../dist/src/story.js';
import {layoutForMission,isWalkable,findPath} from '../dist/src/world.js';
import {MissionSimulation} from '../dist/src/combat.js';
import {insideIncident} from '../dist/src/operations.js';

test('all twenty missions have their own editable map and event modules',async()=>{
 for(const [type,defs] of [['scenarios',SCENARIOS],['campaign',CHAPTERS]]){
  for(const def of defs){
   const {default:config}=await import('../dist/src/'+type+'/'+def.id+'/mission.js');
   const {createMap}=await import('../dist/src/'+type+'/'+def.id+'/map.js');
   assert.equal(config,def);assert.equal(config.createMap,createMap);
   assert.ok(def.story&&def.event?.round>0);assert.ok(def.enemies>0);
   const layout=layoutForMission(def),fresh=layoutForMission(def);
   assert.notEqual(layout,fresh);assert.notEqual(layout.buildings[0],fresh.buildings[0]);
   const original=fresh.buildings[0].name;layout.buildings[0].name='Changed in one mission';
   assert.equal(layoutForMission(def).buildings[0].name,original);
   assert.ok(isWalkable(layout.spawn.x,layout.spawn.y,layout));
   for(const p of layout.entrances||[])assert.ok(isWalkable(p.x,p.y,layout)&&findPath(layout.spawn,p,layout).length);
  }
 }
});
test('three city interiors have mission-specific rooms and real collision; contacts start inside',()=>{
 const ids=['harbor-rescue','depot-warrant','quarter-lockdown'];
 for(const id of ids){
  const m=scenarioFor(id),sim=new MissionSimulation(createScenarioTeam(m),'normal',id);
  assert.ok(sim.units.every(u=>!insideIncident(sim.layout,u)));
  assert.ok([...sim.enemies,...sim.civilians].every(p=>insideIncident(sim.layout,p)));
  assert.ok(sim.layout.rooms.length>=3);
  assert.ok(sim.layout.buildings.filter(b=>['shelf','desk','reception','checkout','pallet','workbench','produce'].includes(b.kind)).every(b=>!isWalkable(b.x,b.y,sim.layout)));
 }
});
