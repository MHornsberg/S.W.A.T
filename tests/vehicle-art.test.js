import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../dist/src/world.js';
import {isVehicle,vehiclePlacement,vehicleTransform,parkingMarks,PASSENGER_MODELS,passengerModel} from '../dist/src/vehicle-art.js';
test('parked vehicles and bay markings share a center, axis and asphalt footprint',()=>{
 for(const layout of MAPS.filter(m=>m.roads))for(const b of layout.buildings.filter(isVehicle)){
  const v=vehiclePlacement(layout,b);
  assert.ok(v.bay,layout.key+' '+b.name+' lacks bay');
  const bay=v.bay;
  assert.ok(Math.abs(v.x-bay.x-bay.w/2)<1e-8);
  assert.ok(Math.abs(v.y-bay.y-bay.d/2)<1e-8);
  const lot=layout.parking.find(l=>l.bays.includes(v.source));
  assert.ok(parkingMarks(layout,lot).some(m=>JSON.stringify(m)===JSON.stringify(bay)));
  assert.ok(bay.x>=lot.x-1e-8&&bay.y>=lot.y-1e-8&&bay.x+bay.w<=lot.x+lot.w+1e-8&&bay.y+bay.d<=lot.y+lot.d+1e-8);
  assert.ok((v.axis==='x'?bay.w:bay.d)>=v.profile.length);
  assert.ok((v.axis==='x'?bay.d:bay.w)>=v.profile.width);
 }
});
test('both visible wheel contacts match world projection, including mirrored vehicles',()=>{
 for(const layout of MAPS)for(const b of layout.buildings.filter(isVehicle)){
  const p=vehiclePlacement(layout,b).profile,t=40,crop={x:23,y:19};
  const a=vehicleTransform(p,t,crop);
  const f=(wheel)=>{const x=(wheel[0]-crop.x-a.ax)*a.sx;return [x,(wheel[1]-crop.y-a.ay)*a.sy+x*a.shear]};
  const r=f(p.rear),s=f(p.front);
  assert.ok(Math.abs(s[0]-r[0]-p.wheelbase*t)<1e-8);
  assert.ok(Math.abs(s[1]-r[1]-p.wheelbase*t*.48)<1e-8);
  assert.ok(Math.abs((s[0]+r[0])/2+p.near*t)<1e-8);
  assert.ok(Math.abs((s[1]+r[1])/2-p.near*t*.48)<1e-8);
 }
});

test('all seven passenger models are used across the authored city maps and stay stable on restart',()=>{
 const used=new Set();
 for(const layout of MAPS.filter(m=>m.roads)){
  const cars=layout.buildings.filter(b=>b.kind==='vehicle');
  const models=cars.map(b=>vehiclePlacement(layout,b).profile.model);
  assert.equal(new Set(models).size,models.length,layout.key+' repeated passenger car');
  for(const [i,b] of cars.entries()){
   used.add(models[i]);
   assert.equal(passengerModel(structuredClone(layout),structuredClone(b)),models[i]);
  }
 }
 assert.deepEqual([...used].sort(),[...PASSENGER_MODELS].sort());
});
