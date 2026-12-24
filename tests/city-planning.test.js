import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../dist/src/world.js';
import {sampleArrival} from '../dist/src/operations.js';
const connected=(a,b)=>a.x<=b.x+b.w&&a.x+a.w>=b.x&&a.y<=b.y+b.d&&a.y+a.d>=b.y;
const inside=(r,p)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.d;
const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.d&&a.y+a.d>b.y;
test('every urban parking area has a marked access connected to a street and a lot',()=>{
 for(const layout of MAPS.filter(m=>m.roads))for(const lot of layout.parking){
  assert.ok(lot.access,layout.key+' parking access missing');
  assert.ok(connected(lot.access,lot),layout.key+' access fails to meet lot');
  assert.ok(layout.roads.some(r=>connected(r,lot.access)),layout.key+' access fails to meet road');
  assert.ok(!layout.buildings.some(b=>['public-bench','waiting','tree','hedge','planter','cafe'].includes(b.kind)&&overlaps(lot,b)),layout.key+' fixtures inside parking');
 }
});
test('authored arrival starts on a road, ends at response truck and stays on paved route',()=>{
 for(const layout of MAPS.filter(m=>m.arrivalRoute)){
  const route=layout.arrivalRoute,truck=layout.response,last=route.at(-1);
  assert.deepEqual(last,{x:truck.x+truck.w/2,y:truck.y+truck.d/2});
  assert.ok(layout.roads.some(r=>inside(r,route[0])));
  for(let i=0;i<=100;i++){
   const q=sampleArrival(route,i/100);
   assert.ok([...layout.roads,...layout.parking,...layout.parking.map(l=>l.access)].some(r=>inside(r,q)),layout.key+' animation leaves paved surface');
   assert.ok(!layout.buildings.some(b=>b!==truck&&q.x>b.x&&q.x<b.x+b.w&&q.y>b.y&&q.y<b.y+b.d),layout.key+' animation crosses object');
  }
 }
});
test('interior seating and filing furniture belong inside the operation building',()=>{
 for(const m of MAPS.filter(m=>m.roads))for(const b of m.buildings.filter(b=>['waiting','desk','reading-table','archive-shelf','shelf','reception','teller','bench'].includes(b.kind)))
  assert.ok(inside(m.incident,b)&&inside(m.incident,{x:b.x+b.w,y:b.y+b.d}),m.key+' '+b.name);
});
