/** Fiktivt terræn: kort, genstande, placeringer og rum. */
import {points,block,wall,machine,container,tree} from "../terrain-helpers.js";
import {door} from '../../doors.js';
export function createMap(){
return {
  terrain:'factory',name:'Voss Works',size:41,spawn:{x:0,y:18},extract:{x:0,y:19},
  formation:points([[0,18],[0,17],[0,19],[1,18],[1,19]]),
  incident:{x:2,y:3,w:36,d:34,name:'Voss Works production floor'},
  rooms:[{x:2,y:3,w:8,d:13,material:'factory',name:'Maintenance'},{x:11,y:3,w:13,d:13,material:'concrete',name:'Assembly and production'},{x:25,y:3,w:13,d:13,material:'factory',name:'Loading workshop'},{x:11,y:28,w:13,d:8,material:'wood',name:'Administration and records'}],
  entrances:points([[1,18],[38,18],[17,37]]),
  doors:[door('factory-west','West loading door',1,17,'y',3,'steel',true),door('factory-east','East loading door',38,17,'y',3,'steel'),door('factory-south','South loading door',17,37,'x',4,'steel'),door('factory-north','North roller door',16,2,'x',3,'steel'),door('factory-maint','Maintenance door',10,7,'y',2,'steel'),door('factory-workshop','Workshop door',24,9,'y',3,'steel')],
  // Åbent tag: man kan faktisk bevæge sig gennem produktionshallerne.
  buildings:[
    block(0,16,1,1,.8,0x34434a,'response-truck','Response vehicle'),wall(1,2,15,1),wall(19,2,20,1),wall(1,3,1,14),wall(1,20,1,17),
    wall(38,3,1,14),wall(38,20,1,17),wall(2,37,15,1),wall(21,37,17,1),
    wall(10,3,1,4),wall(10,9,1,7),wall(10,20,1,6),wall(10,29,1,7),
    wall(24,3,1,6),wall(24,12,1,5),wall(24,21,1,6),wall(24,30,1,6),
    wall(2,16,6,1),wall(12,16,6,1),wall(21,16,3,1),wall(26,16,10,1),
    wall(2,27,6,1),wall(12,27,8,1),wall(26,27,10,1),
    machine(3,5,3,3),machine(12,5,4,3),machine(17,9,4,3),machine(13,20,3,4),
    machine(27,5,3,4),machine(33,6,3,3),machine(28,12,5,2),
    machine(3,22,3,3),machine(3,31,4,3),machine(14,31,4,3),
    machine(28,22,4,2),machine(33,31,3,4),block(3,13,3,1,.65,0x726f62,'workbench','Work bench'),block(14,13,2,1,.65,0x726f62,'pallet','Materials'),block(31,18,2,1,.65,0x726f62,'forklift','Forklift'),block(15,29,3,1,.65,0x726f62,'desk','Administration'),block(1,21,1,1,.8,0x57685f,'dumpster','Skip')
  ],
  enemyCells:points([[8,11],[18,18],[29,18],[18,32],[30,32],[6,19],[19,6],[32,10],[6,35],[35,18],[20,28],[35,26],[25,38],[38,38]]),
  civilianCells:points([[18,19],[31,32],[6,20],[19,32],[32,10]]),
  coverCells:points([[5,10],[7,13],[8,7],[12,9],[18,7],[15,15],[19,18],[21,20],[26,19],[30,11],[34,10],[35,15],[5,19],[7,25],[8,29],[12,30],[20,32],[22,34],[26,30],[30,35],[35,28],[36,19],[13,13],[21,15],[33,20],[16,26],[3,35],[7,36],[28,38],[37,25]]),
  eventPoints:points([[14,12],[16,12],[13,15],[4,12]])
};
}
