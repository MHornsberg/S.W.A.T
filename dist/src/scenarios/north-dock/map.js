/** Fiktivt terræn: kort, genstande, placeringer og rum. */
import {points,block,wall,machine,container,tree} from "../terrain-helpers.js";
export function createMap(){
return {
  terrain:'dock',name:'North Dock Cargo Terminal',size:41,spawn:{x:21,y:11},extract:{x:22,y:12},
  // Havnebassinet afskærer store områder. Tre smalle, sammenhængende kajer.
  buildings:[
    block(1,1,7,5,1.7,0x687a80,'warehouse','Customs'),
    block(10,1,6,4,1.9,0x76807e,'warehouse','Storage'),
    block(1,21,6,5,1.7,0x667783,'warehouse','Dock offices'),
    block(12,23,6,4,1.8,0x7d8171,'warehouse','Repair shed'),
    block(3,33,7,4,1.6,0x68777c,'warehouse','Freight'),
    container(8,7,4,2,0xa36b4f),container(14,7,4,2,0x5d8290),container(20,6,3,2,0x9a8b58),
    container(1,15,3,2,0x64837a),container(8,15,4,2,0xa36b4f),container(15,14,4,2,0x617c91),
    container(20,17,3,2,0xa36b4f),container(6,28,4,2,0x867b54),container(12,30,4,2,0x617c91),
    container(20,31,3,2,0x695b83),container(20,25,3,2,0x9a775d),
    container(28,4,5,1,0x7b8d7f),container(34,7,4,1,0xa36b4f),
    container(29,17,4,1,0x6a8292),container(35,20,4,1,0x9e865e),
    container(28,30,4,1,0xa36b4f),container(35,33,4,1,0x637f90),block(8,10,2,1,.8,0x586e73,'forklift','Forklift'),block(16,10,2,1,.8,0x726f62,'pallet','Freight'),block(1,9,2,1,.8,0x726f62,'van','Service van'),block(13,20,2,1,.65,0x726f62,'workbench','Cargo handling')
  ],
  enemyCells:points([[24,11],[19,18],[31,19],[19,32],[33,32],[6,19],[19,5],[33,6],[6,32],[25,13],[13,28],[38,19],[25,38],[38,32]]),
  civilianCells:points([[32,6],[36,19],[34,32],[19,33],[6,20]]),
  coverCells:points([[21,10],[22,13],[5,10],[7,12],[13,10],[19,9],[24,5],[26,6],[29,6],[37,5],[3,19],[8,19],[14,20],[19,20],[24,19],[26,19],[33,18],[38,18],[5,27],[11,28],[17,28],[24,31],[26,32],[29,32],[36,31],[24,36],[18,35],[11,36],[2,31],[19,12],[24,15],[24,24]]),
  alternateExtract:points([[24,19],[23,12],[13,12]])
};
}
