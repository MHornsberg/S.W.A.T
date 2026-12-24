import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,Officer,normalizeOfficerName,SaveManager} from '../dist/src/model.js';
import {TurnMissionSimulation} from '../dist/src/turns.js';
import {spritePose,characterRow,FRONT_FRAMES,BACK_FRAMES,FRONT_KEY,BACK_KEY} from '../dist/src/sprite-actors.js';

test('rename persists through campaign save and retains ID, XP, gear and rank',()=>{
  const campaign=new Campaign();campaign.promote();campaign.buyAndEquip(1,'urban-camo');
  const officer=campaign.roster[0],before=officer.toJSON();
  assert.ok(officer.rename('  Morten   Hornsberg  '));
  assert.equal(officer.name,'Morten Hornsberg');
  const restored=Campaign.restore(JSON.parse(JSON.stringify(campaign)));
  assert.deepEqual(restored.roster[0].toJSON(),{...before,name:'Morten Hornsberg'});
  assert.equal(restored.roster[1].name,campaign.roster[1].name);
  assert.equal(new TurnMissionSimulation(restored).units[0].officer.name,'Morten Hornsberg');
});
test('names support Danish, apostrophes, hyphens; reject markup and invalid input',()=>{
  for(const name of ["Søren Østergaard","Åse O’Neill","Anne-Marie","A. Chen 2"])assert.equal(normalizeOfficerName(name),name);
  const officer=new Officer(1);
  for(const bad of ['','  ','<img onerror=alert(1)>','"","admin"','123','hello\nworld','A'.repeat(29),null])assert.equal(officer.rename(bad),false);
  assert.equal(officer.name,'Morgan');
  const raw=JSON.parse(JSON.stringify(new Campaign()));delete raw.roster[0].name;raw.roster[1].name='<script>';
  assert.equal(Campaign.restore(raw).roster[0].name,'Morgan');assert.equal(Campaign.restore(raw).roster[1].name,'Reed');
});
test('actual walking distance selects changing stride frames with idle, rear and status poses',()=>{
  const a={type:'officer',id:1,facing:0,moving:true};
  const frames=[0,.31,.62,.94].map(walked=>spritePose({...a,walked}).frame);
  assert.equal(new Set(frames).size,3);
  assert.equal(spritePose({...a,moving:false,walked:.62}).frame,'person-0-0');
  assert.equal(spritePose({...a,facing:Math.PI}).key,BACK_KEY);
  assert.equal(spritePose({...a,crouched:true}).frame,'person-0-3');
  assert.equal(spritePose({type:'enemy',id:1,surrendered:true}).frame,'person-2-2');
  assert.equal(spritePose({type:'enemy',id:1,arrested:true}).frame,'person-2-3');
  assert.equal(spritePose({...a,down:true}).rotation,Math.PI/2);
  assert.deepEqual([1,2,3,4,5].map(id=>characterRow('officer',id)),[0,1,0,1,0]);
});
test('all sprite frames are inside the two source atlases',()=>{
  for(const atlas of [FRONT_FRAMES,BACK_FRAMES])for(const row of atlas)for(const [x,y,w,h] of row)assert.ok(x>=0&&y>=0&&x+w<=1247&&y+h<=1261&&w>0&&h>0);
});
test('distance remains frozen in planning, advances only during real movement',()=>{
  const sim=new TurnMissionSimulation(new Campaign()),u=sim.units[0];
  const target={x:Math.floor(u.x)+1,y:Math.floor(u.y)};
  assert.ok(sim.order(u.id,'move',target));
  sim.tick(.1);assert.equal(u.strideDistance||0,0);
  sim.commitTurn();for(let i=0;i<20;i++)sim.tick(.1);
  assert.ok(u.strideDistance>.5);
  const walked=u.strideDistance;for(let i=0;i<20;i++)sim.tick(.1);assert.equal(u.strideDistance,walked);
});
