import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,Officer} from '../dist/src/model.js';
import {MissionSimulation} from '../dist/src/combat.js';
import {contactStatus} from '../dist/src/fog.js';

test('unlocated enemy status never exposes a hidden position or enables targeting',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),e=sim.enemies[1],s=contactStatus(sim,'enemy',e);
 assert.equal(s.label,'Not located');assert.equal(s.position,null);assert.equal(s.targetable,false);assert.equal(s.state,'unknown');
});
test('surrender is recorded immediately and last known surrender remains explicit when sight is lost',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:u.x,y:u.y-1,attackAt:999,patrolAt:999});sim.surrender(e,u,'negotiation');
 assert.equal(contactStatus(sim,'enemy',e).label,'Surrendered');assert.equal(contactStatus(sim,'enemy',e).targetable,true);
 Object.assign(u,{x:32.5,y:32.5});sim.fog.update(sim);const s=contactStatus(sim,'enemy',e);
 assert.equal(s.label,'Last seen: Surrendered');assert.equal(s.targetable,false);assert.equal(s.position,null);
});
test('arrest status and last verified marker persist after leaving the area',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];
 Object.assign(e,{x:u.x,y:u.y-1,state:'surrendered'});assert.ok(sim.order(u.id,'arrest',e.id,true));sim.unitTick(u,.1);
 assert.equal(e.state,'arrested');assert.equal(sim.stats.arrested,1);
 const location={x:e.x,y:e.y};Object.assign(u,{x:32.5,y:32.5});sim.fog.update(sim);
 const s=contactStatus(sim,'enemy',e);
 assert.equal(s.label,'Arrested');assert.equal(s.resolved,true);assert.equal(s.visible,false);assert.deepEqual(s.position,location);assert.equal(s.targetable,false);
});
test('neutralization is recorded at the moment it happens rather than waiting for the next fog refresh',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];
 Object.assign(e,{x:u.x,y:u.y-1,hp:1});sim.hit(e,u);assert.equal(e.state,'down');assert.equal(sim.stats.neutralized,1);
 const location={x:e.x,y:e.y};
 Object.assign(u,{x:32.5,y:32.5});sim.fog.update(sim);
 const s=contactStatus(sim,'enemy',e);assert.equal(s.label,'Neutralized');assert.equal(s.resolved,true);assert.equal(s.visible,false);assert.equal(s.targetable,false);assert.deepEqual(s.position,location);
});
test('an active moving suspect outside sight reports last seen status but never its current position',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[0];Object.assign(e,{x:u.x,y:u.y-1});sim.fog.update(sim);
 assert.equal(contactStatus(sim,'enemy',e).label,'Hostile');Object.assign(e,{x:32.5,y:32.5});sim.fog.update(sim);
 const s=contactStatus(sim,'enemy',e);assert.equal(s.label,'Last seen: Hostile');assert.equal(s.position,null);assert.equal(s.targetable,false);
});
