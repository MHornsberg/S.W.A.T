import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,ITEMS,Officer,experienceTotal,trackLevel} from '../dist/src/model.js';
import {MissionSimulation} from '../dist/src/combat.js';
import {scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
test('weapon shop has distinct fictional hitpoints, attack speed, accuracy and movement stats; per-officer purchase persists',()=>{
 const c=new Campaign();c.promote();const old=c.credits;
 const weapons=ITEMS.filter(i=>i.slot==='weapon');assert.equal(weapons.length,7);assert.ok(new Set(weapons.map(w=>w.stats.weaponDamage)).size>3);assert.ok(new Set(weapons.map(w=>w.stats.cadence)).size>3);assert.ok(new Set(weapons.map(w=>w.stats.accuracy)).size>3);
 assert.ok(c.buyAndEquip(1,'vector-carbine').ok);assert.equal(c.credits,old-440);assert.equal(c.roster[0].loadout.weapon,'vector-carbine');assert.equal(c.roster[1].loadout.weapon,'patrol-sidearm');
 assert.ok(c.buyAndEquip(1,'patrol-sidearm').ok);assert.ok(c.buyAndEquip(1,'vector-carbine').ok);assert.equal(c.credits,old-440);
 assert.equal(Campaign.restore(JSON.parse(JSON.stringify(c))).roster[0].loadout.weapon,'vector-carbine')
});
test('weapon damage, cadence and accuracy affect actual simulation',()=>{
 const c=new Campaign();const standard=new MissionSimulation(c),u=standard.units[0],e=standard.enemies[0];standard.random=()=>.90;const hp=e.hp;assert.equal(standard.fire(e,u),false);assert.equal(e.hp,hp);assert.equal(u.service.shots,1);assert.equal(u.service.hits,0);
 c.credits=1000;c.buyAndEquip(1,'sentinel-precision');const precision=new MissionSimulation(c),a=precision.units[0],b=precision.enemies[0];precision.random=()=>.90;const before=b.hp;assert.equal(precision.fire(b,a),true);assert.equal(before-b.hp,38);assert.equal(a.service.hits,1);assert.ok(a.attackAt>u.attackAt);assert.ok(a.stamina<a.maxStamina)
});
test('pacifier pulse reduces resolve substantially without standard weapon damage',()=>{const c=new Campaign();c.buyAndEquip(1,'pacifier-pulse');const sim=new MissionSimulation(c),u=sim.units[0],e=sim.enemies[0],hp=e.hp;sim.hit(e,u);assert.equal(hp-e.hp,7);assert.equal(e.resolve,48);sim.hit(e,u);assert.equal(e.state,'surrendered')});
test('armor changes max hitpoints and fatigue affects accuracy',()=>{const c=new Campaign();c.buyAndEquip(1,'reinforced-vest');const sim=new MissionSimulation(c),u=sim.units[0];assert.equal(u.maxHp,115);assert.equal(u.hp,115);const fresh=sim.effectiveAccuracy(u);u.stamina=10;assert.ok(sim.effectiveAccuracy(u)<fresh)});
test('sprint moves faster, drains more stamina, and holding restores stamina',()=>{
 const a=new MissionSimulation(new Campaign()),b=new MissionSimulation(new Campaign()),u=a.units[0],v=b.units[0];
 a.order(u.id,'move',{x:4,y:3});b.order(v.id,'move',{x:4,y:3});b.setSprint(v.id,true);
 for(let i=0;i<8;i++){a.unitTick(u,.1);b.unitTick(v,.1)}assert.ok(v.y<u.y);assert.ok(v.stamina<u.stamina);
 b.order(v.id,'hold');const prior=v.stamina;for(let i=0;i<10;i++){b.time+=.1;b.unitTick(v,.1)}assert.ok(v.stamina>prior);assert.ok(v.stamina<=v.maxStamina)
});
test('negotiation command gains experience and surrender without HP damage or weapon shots',()=>{
 const sim=new MissionSimulation(new Campaign()),u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:u.x,y:u.y-2,attackAt:999,patrolAt:999});const hp=e.hp;
 sim.order(u.id,'negotiate',e.id);for(let i=0;i<80&&e.state==='hostile';i++){sim.time+=.1;sim.unitTick(u,.1)}
 assert.equal(e.state,'surrendered');assert.equal(e.hp,hp);assert.equal(u.service.shots,0);assert.equal(u.service.negotiations,1);assert.ok(u.earnedXP.negotiation>=35);
 sim.order(u.id,'arrest',e.id);for(let i=0;i<50&&e.state!=='arrested';i++){sim.time+=.1;sim.unitTick(u,.1)}assert.equal(e.state,'arrested');assert.equal(u.service.arrests,1)
});
test('guarded hostage cannot be immediately evacuated; rescue order negotiates first and grants hostage release XP',()=>{
 const def=scenarioFor('harbor-rescue'),sim=new MissionSimulation(createScenarioTeam(def),'tactical',def.id),c=sim.civilians[0],u=sim.units[0],guard=sim.activeGuard(c);assert.ok(guard);Object.assign(guard,{x:u.x,y:u.y-2,attackAt:999,patrolAt:999});
 assert.ok(sim.order(u.id,'rescue',c.id));assert.equal(u.order.type,'hostage-negotiation');assert.equal(c.state,'hostage');
 for(let i=0;i<100&&guard.state==='hostile';i++){sim.time+=.1;sim.unitTick(u,.1)}assert.equal(guard.state,'surrendered');assert.equal(u.service.hostageNegotiations,1);assert.ok(u.earnedXP.negotiation>=60);assert.equal(u.service.shots,0)
});
test('safe civilian escort credits only the officer assigned and awards protection XP once',()=>{
 const sim=new MissionSimulation(new Campaign()),u=sim.units[0],civilian=sim.civilians[0];Object.assign(civilian,{state:'evacuating',rescuerId:u.id,x:sim.layout.extract.x+.5,y:sim.layout.extract.y+.5});Object.assign(u,{x:civilian.x,y:civilian.y});sim.tick(.1);assert.equal(civilian.state,'safe');assert.equal(u.earnedXP.civilian,65);assert.equal(u.service.civiliansRescued,1);sim.tick(.1);assert.equal(u.earnedXP.civilian,65)
});
test('experience and career records are staged until campaign promotion then persist individually',()=>{
 const c=new Campaign(),sim=new MissionSimulation(c),u=sim.units[0];sim.award(u,'combat',105);sim.award(u,'fitness',30);u.service.neutralized=2;assert.equal(c.roster[0].xp,0);assert.equal(c.roster[0].experience.combat,0);
 c.promote({},sim.actionExperience,sim.missionService);const officer=c.roster[0];assert.equal(officer.xp,235);assert.equal(officer.experience.combat,105);assert.equal(officer.mastery.combat,2);assert.equal(officer.service.neutralized,2);assert.equal(experienceTotal(c.roster[1].experience),0);
 const restored=Campaign.restore(JSON.parse(JSON.stringify(c)));assert.equal(restored.roster[0].experience.fitness,30);assert.equal(restored.roster[0].service.neutralized,2);assert.ok(restored.roster[0].modifiers.accuracy>new Officer(1).modifiers.accuracy)
});
test('mastery changes stamina, civilian escort, sight and support while capped at level ten',()=>{
 const o=new Officer(1);const before=o.modifiers;o.applyExperience({fitness:950,recon:120,civilian:220,support:100,negotiation:300});assert.equal(trackLevel(50000),10);assert.ok(o.modifiers.maxStamina>before.maxStamina);assert.ok(o.modifiers.vision>before.vision);assert.ok(o.modifiers.escortBonus>before.escortBonus);assert.ok(o.modifiers.healingBonus>before.healingBonus);assert.ok(o.modifiers.negotiationBonus>before.negotiationBonus)
});
test('version two campaign migrates loadout and credits to new weapon and action track system',()=>{
 const raw={version:2,level:1,credits:125,roster:[{id:1,xp:70,inventory:['uniform','vest','radio','urban-camo'],loadout:{uniform:'urban-camo',armor:'vest',equipment:'radio'}}]};
 const c=Campaign.restore(raw);assert.equal(c.credits,125);assert.equal(c.roster[0].xp,70);assert.equal(c.roster[0].loadout.uniform,'urban-camo');assert.equal(c.roster[0].loadout.weapon,'patrol-sidearm');assert.equal(c.toJSON().version,5);assert.equal(experienceTotal(c.roster[0].experience),0)
});
