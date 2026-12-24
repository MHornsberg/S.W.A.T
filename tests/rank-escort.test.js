import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,RANKS,rankForLevel} from '../dist/src/model.js';
import {MissionSimulation,ESCORT} from '../dist/src/combat.js';
import {scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('all five starting officers progress together in the creator’s rank order without automatic recruits',()=>{
 const c=new Campaign();
 assert.deepEqual(RANKS.slice(0,7),['Rookie','Patrol','Officer','Trainee','Sergeant','Master Chief','Lieutenant']);
 assert.equal(c.rank,'Rookie');assert.equal(c.nextRank,'Patrol');
 for(let i=1;i<RANKS.length;i++){
   c.promote();
   assert.equal(c.roster.length,5);
   for(const officer of c.roster){assert.equal(officer.rank,rankForLevel(i+1));assert.equal(officer.missionsCompleted,i)}
 }
 assert.equal(c.nextRank,null);assert.equal(c.rank,'Commissioner');
});
test('existing version-three saves infer original seniority and fill missing positions without losing gear or credits',()=>{
 const raw={version:3,level:3,credits:800,roster:[{id:1,xp:200,inventory:['urban-camo'],loadout:{uniform:'urban-camo'}},{id:2,xp:100},{id:3,xp:0}]};
 const migrated=Campaign.restore(raw);
 assert.deepEqual(migrated.roster.map(o=>o.rank),['Officer','Patrol','Rookie','Rookie','Rookie']);assert.equal(migrated.credits,800);
 assert.equal(migrated.roster[0].xp,200);assert.equal(migrated.roster[0].loadout.uniform,'urban-camo');
 assert.deepEqual(Campaign.restore(JSON.parse(JSON.stringify(migrated))).toJSON(),migrated.toJSON())
});
test('scenario squad remains independent and campaign promotion is not applied on standalone scenario completion',()=>{
 const c=new Campaign();c.promote();const before=JSON.stringify(c);
 const def=scenarioFor('harbor-rescue'),sim=new MissionSimulation(createScenarioTeam(def),'tactical',def.id);
 sim.civilians.forEach(v=>v.state='safe');sim.evaluate(.1);
 assert.equal(sim.result,'success');assert.equal(JSON.stringify(c),before)
});
function rescueFixture(){
 const c=new Campaign(),sim=new MissionSimulation(c,'recruit'),u=sim.units[0],v=sim.civilians[0];
 sim.enemies.forEach(e=>e.state='arrested');Object.assign(u,{x:v.x,y:v.y-1});assert.ok(sim.order(u.id,'rescue',v.id,true));sim.tick(.1);
 assert.equal(v.state,'evacuating');assert.equal(v.rescuerId,u.id);assert.equal(u.order.type,'escort');
 return {sim,u,v}
}
test('civilian follows the patrol officer rather than independently routing to evacuation',()=>{
 const {sim,u,v}=rescueFixture();const extraction=sim.layout.extract;
 assert.deepEqual(u.path.at(-1),extraction);
 let maxGap=0;
 for(let i=0;i<100&&!sim.result;i++){sim.tick(.1);maxGap=Math.max(maxGap,dist(u,v))}
 assert.ok(maxGap<=ESCORT.regroupRange+.35,'distance '+maxGap);
 assert.ok(v.state==='evacuating'||v.state==='safe');assert.ok(!sim.setSprint(u.id,true)||!u.sprint);
 // Hold at an arbitrary point rather than the extraction zone.
 if(v.state==='evacuating'){sim.order(u.id,'hold');for(let i=0;i<20;i++)sim.tick(.1);const old={x:v.x,y:v.y};for(let i=0;i<25;i++)sim.tick(.1);assert.ok(dist(old,v)<.05);assert.ok(dist(v,u)<=ESCORT.followRange+.25);assert.equal(v.state,'evacuating')}
});
test('automatic escort preserves close proximity throughout the complete evacuation and awards only on joint arrival',()=>{
 const {sim,u,v}=rescueFixture();
 let max=0;for(let i=0;i<1800&&!sim.result;i++){sim.tick(.1);if(v.state==='evacuating')max=Math.max(max,dist(u,v))}
 assert.equal(v.state,'safe');assert.equal(sim.result,'success');assert.ok(max<=ESCORT.regroupRange+.35,max);
 const evac={x:sim.layout.extract.x+.5,y:sim.layout.extract.y+.5};
 assert.ok(dist(u,evac)<=ESCORT.extractRange);assert.ok(dist(v,evac)<=ESCORT.extractRange);assert.equal(u.service.civiliansRescued,1);
});
test('civilian waits after escort loss until a replacement physically arrives; no solo evacuation',()=>{
 const c=new Campaign();c.promote();const sim=new MissionSimulation(c,'recruit'),[a,b]=sim.units,v=sim.civilians[0];
 sim.enemies.forEach(e=>e.state='arrested');Object.assign(a,{x:v.x,y:v.y-1});assert.ok(sim.order(a.id,'rescue',v.id));sim.tick(.1);assert.equal(v.rescuerId,a.id);
 a.hp=0;const old={x:v.x,y:v.y};for(let i=0;i<20;i++)sim.tick(.1);assert.equal(v.waiting,true);assert.equal(dist(v,old),0);
 assert.ok(sim.order(b.id,'rescue',v.id));assert.equal(b.order.type,'rendezvous');assert.equal(v.rescuerId,a.id);
 for(let i=0;i<1400&&v.rescuerId!==b.id;i++){sim.tick(.1);if(v.rescuerId!==b.id)assert.equal(dist(v,old),0)}
 assert.equal(v.rescuerId,b.id);assert.equal(v.waiting,false);assert.equal(b.order.type,'escort');assert.ok(dist(v,b)<1.5);
 for(let i=0;i<1400&&!sim.result;i++)sim.tick(.1);assert.equal(v.state,'safe');assert.equal(b.service.civiliansRescued,1);assert.equal(a.service.civiliansRescued,0);
});
test('a civilian placed at EVAC cannot complete without a live escort nearby',()=>{
 const sim=new MissionSimulation(new Campaign()),u=sim.units[0],v=sim.civilians[0];
 Object.assign(v,{state:'evacuating',rescuerId:u.id,x:sim.layout.extract.x+.5,y:sim.layout.extract.y+.5});
 Object.assign(u,{x:32.5,y:32.5});sim.civilianTick(v,.1);assert.equal(v.state,'evacuating');assert.equal(v.waiting,true);assert.equal(u.service.civiliansRescued,0)
});
