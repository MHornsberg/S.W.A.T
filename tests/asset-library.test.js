import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chooseBuildingAsset,rasterBuilding,PARTICLE_KEYS} from '../dist/src/asset-library.js';
const asset=p=>new URL('../dist/assets/kenney/'+p,import.meta.url);
const models=JSON.parse(readFileSync(asset('city-meshes.json'),'utf8'));
test('City Kit has 19 valid, indexed and normalized meshes',()=>{
 assert.equal(Object.keys(models).length,19);
 for(const m of Object.values(models)){
  assert.equal(m.vertices.length%3,0);
  assert.equal(m.faces.length%4,0);
  assert(m.vertices.every(n=>n>=0&&n<=1));
  assert(m.dimensions.every(n=>n>0));
  for(let i=0;i<m.faces.length;i+=4){
   assert(m.faces.slice(i,i+3).every(n=>n>=0&&n<m.vertices.length/3));
   assert(m.faces[i+3]>=0&&m.faces[i+3]<m.colors.length);
  }
 }
});
test('Building ID is stable across locations, and specific building types retain their purpose',()=>{
 const b={w:4,d:5,h:4,style:'modern'};
 assert.equal(chooseBuildingAsset({...b,x:3,y:9}),chooseBuildingAsset({...b,x:18,y:23}));
 assert(models[chooseBuildingAsset(b)]);
 assert.equal(chooseBuildingAsset({...b,assetId:'building-a'}),'building-a');
 assert.equal(chooseBuildingAsset({...b,kind:'warehouse'}),null);
 assert.equal(chooseBuildingAsset({...b,kind:'cabin'}),null);
 assert.equal(chooseBuildingAsset({...b,style:'industrial'}),null);
});
test('Every real model rasterizes without empty or monochrome geometry',()=>{
 for(const [id,m] of Object.entries(models)){
  const {width,height,rgba}=rasterBuilding(m,4,4,5,24);
  let count=0;const colors=new Set();
  for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]){count++;colors.add(rgba[i])}
  assert(count>width*height*.25,id);
  assert(colors.size>20,id);
 }
});
test('Recovered particle assets are real PNG data',()=>{
 for(const key of PARTICLE_KEYS)assert.equal(readFileSync(asset(key+'.png')).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
});
