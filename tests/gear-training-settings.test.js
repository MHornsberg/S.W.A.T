import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,ITEMS,SLOTS,TIERS,filterGear} from '../dist/src/model.js';
import {TRAINING_COURSES,trainingPrice} from '../dist/src/training.js';
import {normalizeSettings,DEFAULT_SETTINGS} from '../dist/src/settings.js';
import {TurnMissionSimulation} from '../dist/src/turns.js';
import {MAPS} from '../dist/src/world.js';

test('six gear tiers exist for every slot and every ID is unique',()=>{
  assert.equal(ITEMS.length,26);assert.equal(new Set(ITEMS.map(i=>i.id)).size,26);
  for(const slot of SLOTS)for(const tier of Object.keys(TIERS)){
    const result=filterGear({slot,tier});assert.ok(result.length,slot+' '+tier);
    assert.ok(result.every(i=>i.slot===slot&&i.tier===tier&&i.art));
  }
  assert.equal(filterGear({ownedOnly:true,inventory:['uniform','radio']}).length,2);
});
test('Legendary gear is purchased, equipped and restored individually; different stats reach simulator',()=>{
  const c=new Campaign();c.credits=9000;const credits=c.credits;
  for(const id of ['aurora-command','atlas-vest','eclipse-camo','oracle-kit'])assert.ok(c.buyAndEquip(1,id).ok);
  assert.equal(c.credits,credits-1900-1950-1850-1800);
  assert.equal(c.roster[1].loadout.armor,'vest');
  const loaded=Campaign.restore(JSON.parse(JSON.stringify(c)));
  const sim=new TurnMissionSimulation(loaded),u=sim.units[0];
  assert.equal(u.hp,145);assert.equal(u.modifiers.concealment,.45);assert.equal(u.modifiers.medkit,true);assert.equal(u.modifiers.weaponDamage,36);
  const old=loaded.credits;assert.ok(loaded.buyAndEquip(1,'atlas-vest').ok);assert.equal(loaded.credits,old);
});
test('training is per officer, max three levels, paid and persistent',()=>{
  const c=new Campaign();c.credits=5000;const initial=c.roster[0].modifiers;
  assert.ok(c.train(1,'sniper').ok);assert.ok(c.train(1,'sniper').ok);assert.ok(c.train(1,'sniper').ok);
  const before=c.credits;assert.equal(c.train(1,'sniper').ok,false);assert.equal(c.credits,before);
  assert.ok(c.train(1,'ethics').ok);assert.ok(c.train(1,'force-entry').ok);assert.ok(c.train(1,'swat').ok);assert.ok(c.train(1,'police-basic').ok);
  assert.equal(c.roster[1].training.sniper,0);
  const loaded=Campaign.restore(JSON.parse(JSON.stringify(c))),u=loaded.roster[0];
  assert.equal(u.training.sniper,3);assert.ok(u.modifiers.accuracy>initial.accuracy);assert.ok(u.modifiers.negotiationBonus>initial.negotiationBonus);assert.ok(u.modifiers.maxStamina>initial.maxStamina);assert.ok(u.modifiers.damage<initial.damage);
  const poor=new Campaign();poor.credits=0;assert.equal(poor.train(1,'ethics').ok,false);assert.equal(poor.roster[0].training.ethics,0);
});
test('settings normalize old saves and reject invalid controls',()=>{
  const old=normalizeSettings({volume:33,motion:false,difficulty:'expert'});
  assert.equal(old.volume,33);assert.equal(old.fog,true);assert.equal(old.motion,false);assert.equal(old.turnSpeed,1);
  const changed=normalizeSettings({fog:false,muted:true,turnSpeed:1.5,cameraZoom:1.4,volume:200});
  assert.equal(changed.fog,false);assert.equal(changed.volume,100);assert.equal(changed.muted,true);assert.equal(changed.turnSpeed,1.5);
  assert.equal(normalizeSettings({turnSpeed:Infinity,cameraZoom:100,fog:'false'}).turnSpeed,1);
});
test('fog setting reveals map and contacts without changing enemy detection or overwriting fog memory',()=>{
  const sim=new TurnMissionSimulation(new Campaign()),e=sim.enemies[0],u=sim.units[0];
  const detection=sim.canDetect(e,u),explored=sim.fog.percent;
  assert.ok(explored<100);
  sim.setFogEnabled(false);assert.equal(sim.fog.percent,100);assert.equal(sim.fog.state(0,0),2);assert.equal(sim.visibleToSquad(e),true);assert.equal(sim.canDetect(e,u),detection);assert.equal(sim.assisted,true);
  sim.setFogEnabled(true);assert.equal(sim.fog.percent,explored);assert.equal(sim.assisted,true);
});
