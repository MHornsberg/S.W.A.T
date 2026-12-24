import test from 'node:test';
import assert from 'node:assert/strict';
import {MATERIALS,materialForSurface,streetAxisClear} from '../dist/src/environment-art.js';
import {MAPS,isWalkable} from '../dist/src/world.js';
import {surfaceAt} from '../dist/src/terrains.js';

test('every logical terrain surface has a matching original material',()=>{
  for(const map of MAPS)for(let y=0;y<map.size;y++)for(let x=0;x<map.size;x++)
    assert.ok(MATERIALS.includes(materialForSurface(surfaceAt(map,x,y))));
});
test('road markings avoid blocked and out-of-bounds cells',()=>{
  for(const map of MAPS.slice(0,3))for(let x=0;x<map.size;x++)for(let y=0;y<map.size;y++){
    if(streetAxisClear(map,x,y,'x',isWalkable)){
      assert.ok(isWalkable(x,y,map));assert.ok(isWalkable(x,y-1,map));assert.ok(isWalkable(x+1,y,map));
    }
    if(streetAxisClear(map,x,y,'y',isWalkable)){
      assert.ok(isWalkable(x,y,map));assert.ok(isWalkable(x-1,y,map));assert.ok(isWalkable(x,y+1,map));
    }
  }
});
