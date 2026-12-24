import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign,Officer,DIFFICULTIES,difficultyKey,missionFor} from '../dist/src/model.js';
import {SCENARIOS,scenarioFor,createScenarioTeam} from '../dist/src/scenarios.js';
import {MAPS,isWalkable,findPath,blocksSight} from '../dist/src/world.js';
import {surfaceAt,terrainSpeed} from '../dist/src/terrains.js';
import {TurnMissionSimulation} from '../dist/src/turns.js';
import {MissionSimulation} from '../dist/src/combat.js';
import {characterPose} from '../dist/src/actors.js';
test('six named difficulties increase decision frequency, endurance and challenge',()=>{
 const keys=Object.keys(DIFFICULTIES);assert.deepEqual(keys,['rookie','novice','normal','hard','svaer','elite']);
 assert.deepEqual(Object.values(DIFFICULTIES).map(d=>d.label),['Rookie','Novice','Normal','Hard','Svær','Elite']);
 for(let i=1;i<keys.length;i++){const a=DIFFICULTIES[keys[i-1]],b=DIFFICULTIES[keys[i]];assert.ok(b.damage>a.damage&&b.health>a.health&&b.decision<a.decision&&b.memory>a.memory)}
 assert.equal(difficultyKey('tactical'),'normal');assert.equal(difficultyKey('expert'),'hard');
 assert.equal(missionFor(1,'elite').enemyCount,5);
});
test('legacy saves with more than five officers retain all existing progress and stop adding officers',()=>{
 const raw={version:3,level:7,credits:321,roster:Array.from({length:7},(_,i)=>({id:i+1,xp:100*i,missionsCompleted:0}))};
 const c=Campaign.restore(raw);assert.equal(c.roster.length,7);assert.equal(c.credits,321);c.promote();assert.equal(c.roster.length,7);assert.equal(c.roster[6].xp,700);
});
test('every new terrain has reachable objectives and connected walkable ground',()=>{
 for(const layout of MAPS.slice(3)){
  const seen=new Set(),queue=[layout.spawn];seen.add(layout.spawn.x+','+layout.spawn.y);
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=queue[i].x+dx,y=queue[i].y+dy,k=x+','+y;if(isWalkable(x,y,layout)&&!seen.has(k)){seen.add(k);queue.push({x,y})}}
  for(let y=0;y<layout.size;y++)for(let x=0;x<layout.size;x++)if(isWalkable(x,y,layout))assert.ok(seen.has(x+','+y),layout.terrain+' '+x+','+y);
  for(const p of [...layout.enemyCells,...layout.civilianCells,...layout.coverCells,layout.extract])assert.ok(findPath(layout.spawn,p,layout).length,layout.terrain+' '+JSON.stringify(p));
 }
 assert.deepEqual(MAPS.slice(3).map(m=>m.terrain),['factory','dock','woodland','urban']);
});
test('water prevents movement but not sight, and dock paths stay on connected piers',()=>{
 const layout=MAPS[4];assert.equal(surfaceAt(layout,31,11),'water');assert.equal(isWalkable(31,11,layout),false);assert.equal(blocksSight(31,11,layout),false);
 assert.equal(surfaceAt(layout,31,19),'pier');const path=findPath(layout.spawn,{x:31,y:19},layout);assert.ok(path.length);assert.ok(path.every(p=>surfaceAt(layout,p.x,p.y)!=='water'));
});
test('woodland rough ground slows movement; factory walls block sight',()=>{
 const wood=MAPS[5],factory=MAPS[3];assert.equal(terrainSpeed(wood,4,10),1);
 let muddy=null;for(let x=0;x<41&&!muddy;x++)for(let y=0;y<41;y++)if(surfaceAt(wood,x,y)==='mud'&&isWalkable(x,y,wood)){muddy={x,y};break}
 assert.ok(muddy);assert.equal(terrainSpeed(wood,muddy.x,muddy.y),.75);
 assert.equal(blocksSight(10,4,factory),true);assert.equal(isWalkable(10,4,factory),false);
});
test('the AI reacts to observed contact and HP; hidden movement is not tracked',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)]),'elite',null,7),u=sim.units[0],e=sim.enemies[0];
 Object.assign(e,{x:18.5,y:9.5,home:{x:18.5,y:9.5},facing:Math.PI/2,attackAt:999,patrolAt:999});Object.assign(u,{x:18.5,y:11.5});
 sim.enemyTick(e,.1);assert.equal(e.tracking,true);assert.notEqual(e.brain.mode,'patrol');
 assert.deepEqual(e.brain.lastSeen,{x:18.5,y:11.5});
 Object.assign(e,{x:18.5,y:9.5});Object.assign(u,{x:18.5,y:11.5});e.hp=e.maxHp*.3;e.brain.nextDecision=0;e.facing=Math.PI/2;sim.time+=.1;sim.enemyTick(e,.1);assert.equal(e.brain.mode,'recover');assert.equal(e.brain.recovered,true);
 const lastSeen={...e.brain.lastSeen};Object.assign(u,{x:32.5,y:32.5});
 sim.enemyTick(e,.1);assert.equal(e.tracking,false);assert.equal(e.brain.mode,'search');
 sim.time+=.6;sim.enemyTick(e,.1);assert.deepEqual(e.brain.lastSeen,lastSeen);assert.deepEqual(e.brain.destination,{x:Math.floor(lastSeen.x),y:Math.floor(lastSeen.y)});assert.ok(e.brain.history.length>=3);
});
test('patrol points are not a fixed circular script and remain valid terrain tiles',()=>{
 const sim=new MissionSimulation(new Campaign(1,[new Officer(1)]),'normal',null,987),e=sim.enemies[1];sim.units[0].hp=0;
 const visited=new Set();for(let i=0;i<250;i++){sim.time+=.1;sim.enemyTick(e,.1);if(e.brain.destination)visited.add(JSON.stringify(e.brain.destination));assert.ok(isWalkable(Math.floor(e.x),Math.floor(e.y),sim.layout))}
 assert.ok(visited.size>=3);
});
test('character pose visibly differs for walking, idle, facing, and crouch',()=>{
 const idle=characterPose({facing:0,time:.2});const walk=characterPose({facing:0,moving:true,time:.2});const other=characterPose({facing:Math.PI,moving:true,time:.2});const crouch=characterPose({crouched:true});
 assert.notEqual(walk.stride,idle.stride);assert.notEqual(walk.dirX,other.dirX);assert.ok(crouch.bodyBob>idle.bodyBob+5);assert.notEqual(characterPose({time:1}).bodyBob,characterPose({time:2}).bodyBob);
});
test('all eight scenarios use a five-member squad and the campaign cycles six environments',()=>{
 assert.equal(SCENARIOS.length,8);
 for(const s of SCENARIOS){const def=scenarioFor(s.id,'normal'),sim=new TurnMissionSimulation(createScenarioTeam(def),'normal',s.id);assert.equal(sim.units.length,5);assert.equal(new Set(sim.units.map(u=>u.officer.skill)).size,5)}
 assert.equal(new Set(Array.from({length:6},(_,i)=>missionFor(i+1).mapIndex)).size,6);
});
