import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,SIZE,CORE_SIZE,isWalkable,findPath,sectorFor} from '../dist/src/world.js';
import {Campaign,Officer} from '../dist/src/model.js';
import {MissionSimulation} from '../dist/src/combat.js';
import {FOG} from '../dist/src/fog.js';
test('each 41×41 handcrafted district has a connected, populated incident building',()=>{
  assert.equal(SIZE,41);assert.ok(Math.abs((SIZE/CORE_SIZE)**2-10)<.1);
  for(const m of MAPS.slice(0,3)){
    assert.equal(m.size,SIZE);assert.ok(m.buildings.length>=35);assert.ok(m.coverCells.length>=40);
    assert.ok(m.rooms.length>=3);assert.ok(m.enemyCells.every(p=>p.x>=m.incident.x&&p.x<m.incident.x+m.incident.w&&p.y>=m.incident.y&&p.y<m.incident.y+m.incident.d));assert.ok(m.civilianCells.every(p=>p.x>=m.incident.x&&p.x<m.incident.x+m.incident.w&&p.y>=m.incident.y&&p.y<m.incident.y+m.incident.d));
    for(const p of [...m.enemyCells,...m.civilianCells,...m.coverCells])assert.ok(findPath(m.spawn,p,m).length>0);
    // Flood-fill every walkable tile to verify the new streets are connected.
    const queue=[m.spawn],seen=new Set([m.spawn.x+','+m.spawn.y]);
    for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=queue[i].x+dx,y=queue[i].y+dy,k=x+','+y;if(isWalkable(x,y,m)&&!seen.has(k)){seen.add(k);queue.push({x,y})}}
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(isWalkable(x,y,m))assert.ok(seen.has(x+','+y),x+','+y)
  }
});
test('fog starts mostly unknown and reveals only areas reached by officer vision',()=>{
  const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),f=sim.fog,u=sim.units[0];
  assert.ok(f.percent>0&&f.percent<40);assert.equal(f.state(32,32),FOG.UNKNOWN);assert.equal(f.state(Math.floor(u.x),Math.floor(u.y)),FOG.VISIBLE);
  assert.equal(sim.visibleToSquad(sim.enemies[1]),false);assert.equal(f.known('enemy',sim.enemies[1].id),null);
  const old={x:Math.floor(u.x),y:Math.floor(u.y)},count=f.exploredCount;
  Object.assign(u,{x:32.5,y:32.5});f.update(sim);assert.equal(f.state(32,32),FOG.VISIBLE);assert.equal(f.state(old.x,old.y),FOG.EXPLORED);assert.ok(f.exploredCount>count);
});
test('building geometry still blocks fog revelation behind walls, and incapacitated officers grant no sight',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0];Object.assign(u,{x:4.5,y:1.5});sim.fog.cells.fill(0);sim.fog.update(sim);assert.equal(sim.fog.state(9,1),FOG.UNKNOWN);
 assert.equal(sim.fog.state(4,1),FOG.VISIBLE);u.hp=0;sim.fog.update(sim);assert.equal(sim.fog.state(4,1),FOG.EXPLORED);assert.equal(sim.fog.cells.includes(FOG.VISIBLE),false);
});
test('live player orders cannot target unseen contacts; lost contact follows last verified location, not hidden moving actor',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],e=sim.enemies[1];
 assert.equal(sim.order(u.id,'engage',e.id,true),false);assert.equal(sim.groupOrder('engage',e.id,true),false);assert.equal(sim.order(u.id,'rescue',sim.civilians[0].id,true),false);
 Object.assign(e,{x:u.x,y:u.y-2,attackAt:999,patrolAt:999});sim.fog.update(sim);assert.ok(sim.order(u.id,'engage',e.id,true));const remembered={x:e.x,y:e.y};assert.ok(sim.fog.known('enemy',e.id));
 Object.assign(e,{x:32.5,y:32.5});sim.fog.update(sim);sim.unitTick(u,.1);assert.deepEqual(u.order.lastKnown,remembered);assert.deepEqual(u.path.at(-1),{x:Math.floor(remembered.x),y:Math.floor(remembered.y)});assert.equal(sim.fog.known('enemy',e.id).x,remembered.x);
 assert.equal(sim.visibleToSquad(e),false);
});
test('moving normally into another city district reveals surrounding terrain rather than all remaining contacts',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)])),u=sim.units[0],initial=sim.fog.exploredCount,contact=sim.enemies[0];sim.enemies.forEach(e=>{e.attackAt=999;e.patrolAt=999;});contact.state='surrendered';
 const goal={x:Math.floor(contact.x),y:Math.floor(contact.y)};assert.ok(sim.order(u.id,'move',goal,true));for(let i=0;i<1000&&u.order;i++)sim.tick(.1);
 assert.ok(Math.hypot(u.x-goal.x-.5,u.y-goal.y-.5)<.2);assert.ok(sim.fog.exploredCount>initial);assert.equal(sim.visibleToSquad(contact),true);assert.ok(sim.fog.known('enemy',contact.id));assert.equal(sim.fog.state(38,38),FOG.UNKNOWN)
});
