import test from 'node:test';
import assert from 'node:assert/strict';
import {TurnMissionSimulation,PHASES,TURN_RULES} from '../dist/src/turns.js';
import {SCENARIOS,scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
import {MAPS} from '../dist/src/world.js';
function make(id){return new TurnMissionSimulation(createScenarioTeam(scenarioFor(id,'tactical')),'tactical',id,12345)}
function advance(sim,phase){for(let i=0;i<100&&sim.phase===phase&&!sim.result;i++)sim.tick(.1)}
function round(sim){assert.ok(sim.commitTurn());advance(sim,PHASES.PLAYER);advance(sim,PHASES.ENEMY)}
test('planning freezes clock and actors; only the current side may act',()=>{
 const sim=make('depot-warrant'),u=sim.units[0], e=sim.enemies[0];
 const original=[u.x,u.y,e.x,e.y,u.hp,sim.time];
 for(let i=0;i<80;i++)sim.tick(.1);
 assert.deepEqual([u.x,u.y,e.x,e.y,u.hp,sim.time],original);
 assert.ok(sim.order(u.id,'move',sim.layout.spawn));
 assert.ok(sim.order(u.id,'move',sim.layout.extract));
 assert.equal(sim.plans.size,1);
 assert.deepEqual(sim.plans.get(u.id).target,sim.layout.extract);
 assert.equal(u.order,null);
 assert.ok(sim.commitTurn());
 assert.equal(sim.order(u.id,'hold',null),false);
 assert.equal(sim.commitTurn(),false);
 advance(sim,PHASES.PLAYER);
 assert.equal(sim.phase,PHASES.ENEMY);
 assert.ok(Math.abs(sim.time-TURN_RULES.playerSeconds)<1e-6);
 assert.deepEqual([e.x,e.y],[original[2],original[3]]);
 const pos=[u.x,u.y];advance(sim,PHASES.ENEMY);
 assert.deepEqual([u.x,u.y],pos);
 assert.equal(sim.round,2);assert.equal(sim.phase,PHASES.PLAN);
 assert.ok(Math.abs(sim.time-6.5)<1e-6);
});
test('support action is queued instead of used during planning',()=>{
 const sim=make('harbor-rescue'),u=sim.units.find(u=>u.modifiers.medkit);
 assert.ok(u);u.hp-=20;const hp=u.hp;
 assert.ok(sim.useKit(u.id));assert.equal(u.hp,hp);assert.equal(u.kitUsed,false);
 sim.commitTurn();assert.ok(u.hp>hp);assert.equal(u.kitUsed,true);
});
test('evacuation moves at round three without modifying global map',()=>{
 const sim=make('harbor-rescue'),before={...sim.layout.extract};
 round(sim);round(sim);assert.equal(sim.round,3);
 assert.notDeepEqual(sim.layout.extract,before);
 assert.deepEqual(MAPS[0].extract,before);assert.equal(sim.eventHistory.length,1);
});
test('additional civilian changes the actual victory condition',()=>{
 const sim=make('depot-warrant'),count=sim.civilians.length;
 round(sim);round(sim);assert.equal(sim.round,3);
 assert.equal(sim.civilians.length,count+1);
 sim.civilians.slice(0,count).forEach(c=>c.state='safe');
 sim.enemies.forEach(e=>e.state='arrested');sim.evaluate(0);
 assert.equal(sim.result,null);sim.civilians.at(-1).state='safe';sim.evaluate(0);
 assert.equal(sim.result,'success');
});
test('blackout restricts line of sight until round six',()=>{
 const sim=make('quarter-lockdown'),u=sim.units[0],e=sim.enemies[0];
 const sight=sim.officerSight(u),enemySight=sim.sightRange(e);
 sim.enemies.forEach(e=>e.state='surrendered'); // Isoler synsreglen fra kamp og mulige tab.
 round(sim);round(sim);assert.equal(sim.round,3);
 assert.ok(Math.abs(sim.officerSight(u)-sight*.65)<1e-9);
 assert.ok(Math.abs(sim.sightRange(e)-enemySight*.75)<1e-9);
 round(sim);round(sim);round(sim);assert.equal(sim.round,6);
 assert.equal(sim.officerSight(u),sight);assert.equal(sim.sightRange(e),enemySight);
});
test('control relocation resets progress; three uninterrupted enemy turns secure new zone',()=>{
 const sim=make('square-control'),old={...sim.mission.control};
 sim.enemies.forEach(e=>e.state='arrested');
 Object.assign(sim.units[0],{x:old.x+.5,y:old.y+.5});
 round(sim);assert.equal(sim.controlRounds,1);
 round(sim);assert.equal(sim.round,3);assert.notDeepEqual(sim.mission.control,old);
 assert.equal(sim.controlRounds,0);
 const p=sim.mission.control;Object.assign(sim.units[0],{x:p.x+.5,y:p.y+.5});
 round(sim);assert.equal(sim.controlRounds,1);
 round(sim);round(sim);assert.equal(sim.result,'success');
});
test('all eight turn-based scenarios are winnable via actual simulation orders',()=>{
 for(const def of SCENARIOS){
  const sim=make(def.id);
  for(let n=0;n<(def.id==='bank-hostages'?320:150)&&!sim.result;n++){
   const alive=sim.units.filter(u=>u.hp>0);
   if(alive.every(u=>!u.order)){
    if(def.goal==='rescue'){
      const c=sim.civilians.find(c=>c.state==='hostage');if(c)sim.groupOrder('rescue',c.id);
    }else{
      const e=sim.enemies.find(e=>e.state==='hostile'||e.state==='surrendered');
      if(e)sim.groupOrder(def.id==='bank-hostages'&&e.state==='hostile'?'negotiate':def.goal==='hostage'||e.state==='surrendered'||e.id===def.priorityId?'arrest':'engage',e.id);
      else if(def.goal==='control')sim.groupOrder('move',{x:sim.mission.control.x,y:sim.mission.control.y});
      else {const c=sim.civilians.find(c=>c.state==='hostage');if(c)sim.groupOrder('rescue',c.id);}
    }
   }
   for(const u of alive){if(u.hp<90)sim.skill(u.id);if(u.hp<65)sim.useKit(u.id)}
   round(sim);
  }
  assert.equal(sim.result,'success',def.id+': '+JSON.stringify({result:sim.result,stats:sim.stats,log:sim.log,unitHp:sim.units.map(u=>u.hp),round:sim.round}));
 }
});
