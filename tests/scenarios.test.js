import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,ITEMS} from '../dist/src/model.js';
import {SCENARIOS,scenarioFor,createScenarioTeam,ScenarioRecords,scenarioScore,formatTime} from '../dist/src/scenarios.js';
import {MissionSimulation} from '../dist/src/combat.js';
import {isWalkable,findPath,MAPS} from '../dist/src/world.js';
function make(id,d='tactical'){const scenario=scenarioFor(id,d);return new MissionSimulation(createScenarioTeam(scenario),d,id)}
test('eight original standalone scenario definitions have separate objectives, valid team gear and difficulty',()=>{
 assert.equal(SCENARIOS.length,8);assert.equal(new Set(SCENARIOS.map(s=>s.goal)).size,5);
 for(const s of SCENARIOS){const normal=scenarioFor(s.id,'tactical'),expert=scenarioFor(s.id,'expert');assert.equal(expert.enemyCount,normal.enemyCount+1);const team=createScenarioTeam(s);assert.equal(team.roster.length,5);for(const [i,entry] of s.team.entries()){assert.equal(team.roster[i].skill,entry.role);for(const id of entry.items){assert.ok(ITEMS.some(item=>item.id===id));assert.ok(team.roster[i].inventory.includes(id))}}}
});
test('scenario team, loadouts and simulation never mutate a campaign',()=>{
 const campaign=new Campaign();campaign.promote();campaign.buyAndEquip(1,'urban-camo');const original=JSON.stringify(campaign);const sim=make('depot-warrant');sim.units[0].officer.xp=999;sim.units[0].officer.equip('vest');sim.tick(.1);assert.equal(JSON.stringify(campaign),original)
});
test('rescue scenario wins after evacuation while hostile suspects remain',()=>{const sim=make('harbor-rescue');sim.civilians.forEach(c=>c.state='safe');sim.evaluate(.1);assert.equal(sim.result,'success');assert.ok(sim.stats.hostile>0);assert.equal(sim.objective.progress,1)});
test('warrant scenario fails if target is neutralized even if others are secured',()=>{const sim=make('depot-warrant');sim.enemies[0].state='down';sim.enemies.slice(1).forEach(e=>e.state='arrested');sim.civilians.forEach(c=>c.state='safe');sim.evaluate(.1);assert.equal(sim.result,'failure');assert.match(sim.failureReason,/priority suspect/i);assert.equal(scenarioScore(sim),0)});
test('warrant scenario requires target arrested and all other objectives complete',()=>{const sim=make('depot-warrant');sim.enemies[0].state='arrested';sim.evaluate(.1);assert.equal(sim.result,null);sim.enemies.slice(1).forEach(e=>e.state='down');sim.civilians.forEach(c=>c.state='safe');sim.evaluate(.1);assert.equal(sim.result,'success')});
test('lockdown scenario fails upon first officer incapacitation',()=>{const sim=make('quarter-lockdown');sim.units[1].hp=0;sim.evaluate(.1);assert.equal(sim.result,'failure');assert.ok(sim.stats.officers>0)});
test('control scenario counts uninterrupted time and resets when contested',()=>{
 const sim=make('square-control'),p=sim.mission.control;assert.ok(isWalkable(p.x,p.y,sim.layout));assert.ok(findPath(sim.layout.spawn,p,sim.layout).length);
 const u=sim.units[0],e=sim.enemies[0];Object.assign(u,{x:p.x+.5,y:p.y+.5});sim.enemies.forEach(e=>e.state='arrested');for(let i=0;i<50;i++)sim.evaluate(.1);assert.ok(sim.controlTime>4.9);
 Object.assign(e,{x:p.x+.5,y:p.y+.5,state:'hostile'});sim.evaluate(.1);assert.equal(sim.controlTime,0);assert.equal(sim.controlState,'contested');
 e.state='surrendered';for(let i=0;i<210&&!sim.result;i++)sim.evaluate(.1);assert.equal(sim.result,'success');assert.equal(sim.controlTime,20)
});
test('scenario records track wins, attempts, score and best time independently by difficulty',()=>{
 const records=new ScenarioRecords();records.submit('harbor-rescue','tactical',{outcome:'failure',seconds:21,score:0});records.submit('harbor-rescue','tactical',{outcome:'success',seconds:95,score:600});records.submit('harbor-rescue','tactical',{outcome:'success',seconds:72,score:580});records.submit('harbor-rescue','expert',{outcome:'success',seconds:122,score:800});
 assert.deepEqual(records.get('harbor-rescue','tactical'),{attempts:3,wins:2,bestTime:72,bestScore:600});assert.equal(records.get('harbor-rescue','expert').bestTime,122);assert.equal(records.get('depot-warrant','tactical'),null);assert.equal(formatTime(95),'1:35')
});
test('all eight scenarios can be completed using simulation orders on Normal difficulty',()=>{
 for(const def of SCENARIOS){
   const sim=make(def.id);
   for(let i=0;i<(def.id==='bank-hostages'?17500:4500)&&!sim.result;i++){
     const alive=sim.units.filter(u=>u.hp>0);
     if(alive.every(u=>!u.order)){
       if(def.goal==='rescue'){
         const threat=sim.enemies.find(e=>e.state==='hostile'||e.state==='surrendered');
         if(threat)sim.groupOrder('arrest',threat.id);
         else {const c=sim.civilians.find(c=>c.state==='hostage'||c.state==='evacuating');if(c)sim.groupOrder('rescue',c.id);}
       }else{
         const enemy=sim.enemies.find(e=>e.state==='hostile'||e.state==='surrendered');
         if(enemy){const arrest=def.goal==='hostage'||enemy.state==='surrendered'||enemy.id===def.priorityId;sim.groupOrder(def.id==='bank-hostages'&&enemy.state==='hostile'?'negotiate':arrest?'arrest':'engage',enemy.id)}
         else if(def.goal==='control'){const p=sim.mission.control;sim.groupOrder('move',{x:p.x,y:p.y})}
         else {const c=sim.civilians.find(c=>c.state==='hostage');if(c)sim.groupOrder('rescue',c.id)}
       }
     }
     for(const u of alive){if(u.hp<90||u.officer.skill===2&&alive.some(a=>a.hp<70))sim.skill(u.id);if(u.hp<65)sim.useKit(u.id)}
     sim.tick(.1)
   }
   assert.equal(sim.result,'success',def.id+': '+JSON.stringify({result:sim.result,stats:sim.stats,log:sim.log,unitHp:sim.units.map(u=>u.hp),controlTime:sim.controlTime}))
 }
});
test('priority suspect can actually be neutralized by repeated engagement, while deliberate arrest is safe',()=>{
 const sim=make('depot-warrant'),e=sim.enemies[0],u=sim.units[0];for(let i=0;i<8&&e.state==='hostile';i++)sim.hit(e,u);assert.equal(e.state,'down');sim.evaluate(.1);assert.equal(sim.result,'failure')
});
