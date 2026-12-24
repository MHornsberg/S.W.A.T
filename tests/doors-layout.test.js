import test from 'node:test';
import assert from 'node:assert/strict';
import {TurnMissionSimulation} from '../dist/src/turns.js';
import {scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
import {MAPS,isWalkable,blocksSight,findPath} from '../dist/src/world.js';
import {doorById,doorAt,roomAt,roomStatus,DOOR_ACTION_SECONDS,doorAdjacentCells} from '../dist/src/doors.js';
const bank=()=>new TurnMissionSimulation(createScenarioTeam(scenarioFor('bank-hostages','tactical')),'tactical','bank-hostages',12345);
const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.d&&a.y+a.d>b.y;
const encloses=(a,b)=>a.x<=b.x&&a.y<=b.y&&a.x+a.w>=b.x+b.w&&a.y+a.d>=b.y+b.d;
test('every authored doorway is walkable with two accessible sides',()=>{
 for(const layout of MAPS)for(const d of layout.doors||[]){
  for(const p of d.cells){assert.ok(isWalkable(p.x,p.y,layout),d.id);assert.equal(doorAt(layout,p.x,p.y),d);assert.equal(blocksSight(p.x,p.y,layout),!d.open);}
  assert.ok(doorAdjacentCells(d).filter(p=>isWalkable(p.x,p.y,layout)).length>=2,d.id);
 }
});
test('doors change actual sight and remain independent between missions',()=>{
 const sim=bank(),other=bank(),d=doorById(sim.layout,'bank-front');
 const outside={x:17.5,y:20.5},inside={x:17.5,y:18.5};
 assert.equal(sim.canSee(outside,inside),false);
 assert.ok(sim.setDoorOpen(d,true,sim.units[0]));
 assert.equal(sim.canSee(outside,inside),true);
 assert.equal(doorById(other.layout,d.id).open,false);
 assert.equal(MAPS.find(m=>m.key==='bank').doors[0].open,false);
});
test('door orders only change state during the player turn',()=>{
 const sim=bank(),u=sim.units[0],d=doorById(sim.layout,'bank-front');
 Object.assign(u,{x:17.5,y:20.5});
 assert.ok(sim.order(u.id,'door',{id:d.id,open:true}));
 sim.tick(.1);assert.equal(d.open,false);
 assert.ok(sim.commitTurn());sim.tick(.1);assert.equal(d.open,true);
 assert.equal(sim.fog.doors.get(d.id),true);
});
test('door cannot close on an occupied opening and closes when clear',()=>{
 const sim=bank(),u=sim.units[0],d=doorById(sim.layout,'bank-front');
 sim.setDoorOpen(d,true,u);Object.assign(u,{x:17.5,y:19.5});
 assert.equal(sim.setDoorOpen(d,false,u),false);assert.equal(d.open,true);
 Object.assign(u,{x:17.5,y:20.5});
 assert.ok(sim.setDoorOpen(d,false,u));assert.equal(d.open,false);
});
test('walking through a closed door opens it and waits for the animation',()=>{
 const sim=bank(),u=sim.units[0],d=doorById(sim.layout,'bank-front');
 Object.assign(u,{x:17.5,y:20.5,path:[{x:17,y:19}]});
 sim.walk(u,2,.1);assert.equal(d.open,true);assert.equal(u.y,20.5);
 sim.walk(u,2,.1);assert.equal(u.y,20.5);
 sim.time+=DOOR_ACTION_SECONDS+.01;sim.walk(u,2,.1);
 assert.ok(u.y<20.5);
});
test('rooms use their specific footprint, and visits are recorded separately from sight',()=>{
 const sim=bank(),u=sim.units[0],office=roomAt(sim.layout,{x:14.5,y:9.5});
 assert.equal(office.name,'OFFICES');
 assert.equal(roomStatus(sim,office,isWalkable).seen,0);
 Object.assign(u,{x:14.5,y:9.5});sim.fog.update(sim);
 assert.ok(roomStatus(sim,office,isWalkable).seen>=1);
});
test('city objects, planting and parking avoid traffic lanes; vehicles sit in parking bays',()=>{
 for(const layout of MAPS.filter(m=>m.roads)){
  for(const b of layout.buildings)assert.ok(!layout.roads.some(r=>overlaps(r,b)),layout.key+': '+b.name);
  for(const p of layout.parking)assert.ok(!layout.roads.some(r=>overlaps(r,p)),layout.key+' parking overlaps road');
  for(const b of layout.buildings.filter(b=>['vehicle','van','response-truck'].includes(b.kind)))assert.ok(layout.parking.some(p=>encloses(p,b)),layout.key+': '+b.name);
  assert.ok(layout.buildings.some(b=>!b.kind&&b.h>=5),layout.key+' needs varied heights');
  if(layout.patrolPoint)assert.ok(layout.parking.some(p=>p.bays.some(b=>encloses(b,{...layout.patrolPoint,w:0,d:0}))));
 }
});
test('landscape and furniture preserve access to contacts and cover',()=>{
 for(const m of MAPS)for(const p of [...m.enemyCells,...m.civilianCells,...m.coverCells]){
  assert.ok(isWalkable(p.x,p.y,m));
  assert.ok(findPath(m.spawn,p,m).length||p.x===m.spawn.x&&p.y===m.spawn.y,m.name+' '+p.x+','+p.y);
 }
});
