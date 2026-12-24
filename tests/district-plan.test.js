import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../dist/src/world.js';
import { districtPlan, intersects } from '../dist/src/district-plan.js';

test('background districts are deterministic, outside play space and clear of roads',()=>{
 for(const map of MAPS.filter(m=>m.roads)){
  const snapshot=JSON.stringify(map);
  const plan=districtPlan(map);
  assert.deepEqual(plan,districtPlan(map));
  assert.equal(JSON.stringify(map),snapshot);
  const play={x:0,y:0,w:map.size,d:map.size};
  assert.ok(plan.buildings.length>20,map.key);
  for(const [i,b] of plan.buildings.entries()){
   assert.ok(!intersects(b,play),map.key);
   assert.ok(!plan.roads.some(r=>intersects(b,r)),map.key);
   assert.ok(!plan.buildings.slice(i+1).some(r=>intersects(b,r)),map.key);
  }
  for(const t of plan.trees){
   const b={x:t.x-.1,y:t.y-.1,w:.2,d:.2};
   assert.ok(!plan.roads.some(r=>intersects(b,r)),map.key);
   assert.ok(!plan.buildings.some(r=>intersects(b,r)),map.key);
  }
 }
});
test('roads leaving the authored map extend to the outer district',()=>{
 for(const map of MAPS.filter(m=>m.roads))for(const [i,r] of map.roads.entries()){
  const a=districtPlan(map).roads[i],x=r.axis==='x',s=x?r.x:r.y,len=x?r.w:r.d;
  const start=x?a.x:a.y,end=start+(x?a.w:a.d);
  if(s===0)assert.equal(start,-26);
  if(s+len===map.size)assert.equal(end,map.size+26);
 }
});
