import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,Officer,missionFor,DIFFICULTIES} from '../dist/src/model.js';
import {findPath,MAPS,isWalkable} from '../dist/src/world.js';
import {MissionSimulation} from '../dist/src/combat.js';
test('campaign starts with five officers and promotions retain the exact roster',()=>{
 const c=new Campaign(),ids=c.roster.map(o=>o.id);
 for(let i=1;i<=12;i++){assert.equal(c.level,i);assert.equal(c.roster.length,5);c.promote();assert.deepEqual(c.roster.map(o=>o.id),ids);assert.equal(c.roster[0].xp,i*100)}
});
test('save restoration preserves skills and XP',()=>{const c=new Campaign();c.promote();const loaded=Campaign.restore(JSON.parse(JSON.stringify(c)));assert.equal(loaded.level,2);assert.equal(loaded.roster[1].specialization.name,'Negotiator');assert.equal(loaded.roster[0].xp,100);assert.equal(Campaign.restore({version:1,level:2,roster:[]}),null)});
test('all mission contact positions and extraction reachable on all three original maps',()=>{for(const layout of MAPS)for(const t of [...layout.enemyCells,...layout.civilianCells,layout.extract]){const path=findPath(layout.spawn,t,layout);assert.ok(path.length>0,JSON.stringify(t));assert.deepEqual(path.at(-1),t);assert.ok(path.every(p=>isWalkable(p.x,p.y,layout)))}});
test('mission level and difficulty increase opposition',()=>{assert.equal(missionFor(1).enemyCount,2);assert.equal(missionFor(3).enemyCount,4);assert.equal(missionFor(1,'expert').enemyCount,3);assert.ok(missionFor(1,'expert').difficulty.damage>missionFor(1,'recruit').difficulty.damage);assert.equal(missionFor(4).mapIndex,5);assert.equal(missionFor(7).mapIndex,0)});
test('hostile enemy autonomously damages a nearby officer',()=>{const sim=new MissionSimulation(new Campaign(1,[new Officer(1)]));const u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:u.x,y:u.y-1,facing:Math.PI/2,attackAt:0});sim.tick(.1);assert.ok(u.hp<100);assert.ok(sim.events.some(x=>x.type==='shot'&&x.enemy))});
test('shield is active and cannot be spammed',()=>{const sim=new MissionSimulation(new Campaign());const u=sim.units[0];assert.ok(sim.skill(u.id));assert.ok(u.shieldUntil>sim.time);assert.equal(sim.skill(u.id),false)});
test('surrendered suspect is arrested without additional attack',()=>{const sim=new MissionSimulation(new Campaign());const u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:u.x,y:u.y-1,state:'surrendered'});assert.ok(sim.order(u.id,'arrest',e.id));sim.tick(.1);assert.equal(e.state,'arrested')});
test('failure when all officers incapacitated does not promote',()=>{const c=new Campaign(),sim=new MissionSimulation(c);sim.units.forEach(u=>u.hp=0);sim.tick(.1);assert.equal(sim.result,'failure');assert.equal(c.level,1)});
test('complete playable first mission by orders, including civilian evacuation',()=>{const c=new Campaign(),sim=new MissionSimulation(c,'tactical'),u=sim.units[0];for(let i=0;i<2000&&!sim.result;i++){if(!u.order){const enemy=sim.enemies.find(e=>e.state==='hostile'||e.state==='surrendered');if(enemy)sim.order(u.id,enemy.state==='surrendered'?'arrest':'engage',enemy.id);else {const civilian=sim.civilians.find(c=>c.state==='hostage');if(civilian)sim.order(u.id,'rescue',civilian.id)}}if(u.hp<85)sim.skill(u.id);sim.tick(.1)}assert.equal(sim.result,'success',JSON.stringify({health:u.hp,stats:sim.stats,log:sim.log}));assert.equal(sim.stats.safe,1);assert.equal(c.level,1);c.promote();assert.equal(c.level,2);assert.equal(c.roster.length,5)});
test('group move issues distinct destination cells to each living officer',()=>{const c=new Campaign();c.promote();c.promote();const sim=new MissionSimulation(c);assert.ok(sim.groupOrder('move',{x:4,y:9}));assert.equal(sim.units.filter(u=>u.order?.type==='move').length,5);assert.equal(new Set(sim.units.map(u=>JSON.stringify(u.order.target))).size,5)});
test('all mission variants are winnable via simulator on tactical difficulty',()=>{const c=new Campaign();for(let level=1;level<=3;level++){const sim=new MissionSimulation(c,'tactical');for(let i=0;i<2200&&!sim.result;i++){const alive=sim.units.filter(u=>u.hp>0);const e=sim.enemies.find(e=>e.state==='hostile'||e.state==='surrendered');if(e&&alive.every(u=>!u.order))sim.groupOrder(e.state==='surrendered'?'arrest':'engage',e.id);else if(!e){const civ=sim.civilians.find(x=>x.state==='hostage');if(civ&&alive.every(u=>!u.order))sim.groupOrder('rescue',civ.id)}for(const u of alive)if(u.hp<90)sim.skill(u.id);sim.tick(.1)}assert.equal(sim.result,'success','level '+level+' '+JSON.stringify(sim.stats));c.promote()}});
test('enemy eyesight is directional; an officer behind is not detected or attacked',()=>{
  const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:4.5,y:9.5,facing:-Math.PI/2,attackAt:0,patrolAt:999});Object.assign(u,{x:4.5,y:12.5});
  assert.equal(sim.canDetect(e,u),false);const hp=u.hp;sim.enemyTick(e,.1);assert.equal(u.hp,hp);assert.equal(e.tracking,false);e.facing=Math.PI/2;assert.equal(sim.canDetect(e,u),true)
});
test('building geometry blocks enemy line of sight and clips the visible ray',()=>{
  const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:4.5,y:1.5,facing:0});Object.assign(u,{x:9.5,y:1.5});
  assert.equal(sim.canSee(e,u),false);assert.equal(sim.canDetect(e,u),false);assert.ok(sim.sightRay(e,0,5.6).x<6.2)
});
test('cover requires a marked position, crouches on arrival, and leaves cover when moving',()=>{
  const sim=new MissionSimulation(new Campaign()),u=sim.units[0];
  assert.ok(sim.order(u.id,'cover',{x:4,y:10}));for(let i=0;i<30;i++)sim.tick(.1);assert.equal(u.inCover,true);assert.ok(sim.coverAt(u));assert.ok(sim.order(u.id,'move',{x:5,y:10}));assert.equal(u.inCover,false)
});
test('physical cover blocks sight from one side but leaves an open side visible',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];
 Object.assign(u,{x:4.5,y:10.5,inCover:true});Object.assign(e,{x:3.5,y:10.5,facing:0});
 assert.ok(sim.coverAt(u).sources.length);assert.equal(sim.canSee(e,u),false);assert.equal(sim.coverOccludes(e,u),true);assert.equal(sim.canDetect(e,u),false);
 Object.assign(e,{x:5.5,y:10.5,facing:Math.PI});assert.equal(sim.coverOccludes(e,u),false);assert.equal(sim.canDetect(e,u),true);
});
test('loss of eye contact clears enemy tracking instead of following hidden officer',()=>{
  const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:4.5,y:9.5,facing:Math.PI/2,patrolAt:999,attackAt:999});Object.assign(u,{x:4.5,y:11.5});sim.enemyTick(e,.1);assert.ok(e.tracking);
  Object.assign(u,{x:4.5,y:7.5});sim.enemyTick(e,.1);assert.equal(e.tracking,false);assert.equal(e.path.length,0)
});
test('camouflage and armor are purchased per officer and unequipped free; no duplicate charge',()=>{
  const c=new Campaign();c.promote();const before=c.credits;
  assert.ok(c.buyAndEquip(1,'urban-camo').ok);assert.equal(c.credits,before-250);assert.equal(c.roster[0].modifiers.concealment,.75);assert.equal(c.roster[1].modifiers.concealment,1);
  assert.ok(c.buyAndEquip(1,'uniform').ok);assert.equal(c.roster[0].modifiers.concealment,1);assert.ok(c.buyAndEquip(1,'urban-camo').ok);assert.equal(c.credits,before-250);
  const loaded=Campaign.restore(JSON.parse(JSON.stringify(c)));assert.equal(loaded.credits,c.credits);assert.equal(loaded.roster[0].loadout.uniform,'urban-camo');assert.equal(loaded.roster[1].loadout.uniform,'uniform')
});
test('camouflage really reduces enemy detection range',()=>{
  const c=new Campaign(),first=new MissionSimulation(c),u=first.units[0],e=first.enemies[0];Object.assign(e,{x:4.5,y:6.5,facing:Math.PI/2});Object.assign(u,{x:4.5,y:11.5});assert.equal(first.canDetect(e,u),true);
  c.buyAndEquip(1,'urban-camo');const second=new MissionSimulation(c);Object.assign(second.enemies[0],e);Object.assign(second.units[0],{x:u.x,y:u.y});assert.equal(second.canDetect(second.enemies[0],second.units[0]),false)
});
test('field medical kit works once; insufficient funds reject purchases',()=>{
  const c=new Campaign();assert.ok(c.buyAndEquip(1,'medkit').ok);assert.equal(c.buyAndEquip(1,'reinforced-vest').ok,false);
  const sim=new MissionSimulation(c),u=sim.units[0];u.hp=45;assert.ok(sim.useKit(u.id));assert.equal(u.hp,80);assert.equal(sim.useKit(u.id),false)
});
test('legacy saved campaigns migrate without losing level, XP or roster',()=>{
  const c=Campaign.restore({version:1,level:2,roster:[{id:1,xp:100},{id:2,xp:0}]});assert.equal(c.level,2);assert.equal(c.roster[0].xp,100);assert.equal(c.roster[1].loadout.armor,'vest');assert.ok(c.credits>0);assert.equal(c.toJSON().version,5)
});
test('all marked cover cells are reachable',()=>{for(const layout of MAPS)for(const p of layout.coverCells){assert.ok(isWalkable(p.x,p.y,layout));assert.ok(findPath(layout.spawn,p,layout).length>0)}});
