/** Originalt håndbygget kort. Alle positioner er spilkoordinater. */
import {pt,points,o,room,wall,building,park,road,shell,base,staging} from "../map-helpers.js";
import {door} from '../../doors.js';
export function createMap(){
 const a={x:13,y:5,w:17,d:18};
 const map=base('depot','Meridian Freight Depot',a,[
  room(14,6,15,16,'factory','Freight warehouse'),room(14,6,5,5,'wood','Dispatch office'),room(25,6,4,5,'concrete','Break room'),room(14,18,15,4,'concrete','Loading bay')
 ],[
  ...staging,...shell(a.x,a.y,a.w,a.d),wall(19,6,1,3),wall(19,10,1,2),wall(14,11,5,1),wall(24,6,1,3),wall(24,11,1,1),wall(25,11,4,1),
  o(15,7,3,1,.8,'reception','Dispatch'),o(26,7,2,1,.55,'bench','Seating'),o(14,6,1,1,.7,"shelf","Dispatch records"),o(28,6,1,1,.75,"desk","Break room table"),
  o(15,13,3,2,.85,'pallet','Cargo pallets'),o(21,7,2,3,1.1,'shelf','Freight shelving'),o(21,13,3,2,1,'pallet','Cargo'),
  o(26,13,2,3,.8,'workbench','Repair workbench'),o(15,19,3,1,.8,'pallet','Cargo pallets'),o(23,20,2,1,.8,'forklift','Forklift'),
  o(31,7,5,2,1.3,'container','Cargo',0x90735c),o(31,12,5,2,1.3,'container','Cargo',0x577a86),
  o(32,17,3,2,.85,'pallet','Pallets'),o(15,25,3,1,.8,'van','Delivery van'),o(22,25,3,1,.8,'van','Delivery van'),o(27,25,1,1,.7,'dumpster','Waste'),
  building(2,23,5,4,2.9,'WORKSHOP','industrial'),building(13,31,9,7,1.7,'REPAIR SHED','industrial'),building(29,31,7,7,2.1,'STORAGE','industrial'),
  building(16,0,10,3,6.6,'FREIGHT OFFICE','modern'),o(11,23,1,1,1.6,'tree','Tree'),building(1,20,5,2,2.1,'GARAGE','industrial'),o(34,21,2,1,.8,'pallet','Wrapped freight'),o(33,24,2,1,.8,'pallet','Wrapped freight'),o(11,30,1,1,1.7,'tree','Tree')
 ],[park(0,14,8,7,'grass'),park(10,3,27,24,'concrete'),park(0,30,41,11,'concrete'),park(11,30,1,11,'grass'),park(23,31,5,8,'gravel')],[road(8,0,3,41),road(0,27,41,3),road(37,0,3,41)],
 [[17,10],[22,11],[26,12],[18,16],[20,19],[27,19],[22,17],[16,18],[24,16],[26,9],[24,10],[28,21],[14,16],[22,21]],
 [[17,9],[23,11],[28,10],[18,15],[26,18]],[[21,22],[21,5],[13,14],[29,14]]);
 map.parking.push({x:14,y:24,w:15,d:3,bays:[{x:14.5,y:24,w:4,d:2},{x:21.5,y:24,w:4,d:2}],access:{x:19,y:27,w:2,d:.1}});
 map.crosswalks.push({x:8,y:12,w:3,d:1,axis:'x'},{x:21,y:27,w:1,d:3,axis:'y'});
 map.doors=[door('depot-loading','Loading bay entrance',21,22,'x',2,'steel'),door('depot-north','North entry',21,5,'x',2,'steel'),door('depot-west','West entry',13,14,'y',2,'steel'),door('depot-east','East entry',29,14,'y',2,'steel'),door('depot-office','Dispatch door',19,9,'y',1,'wood'),door('depot-break','Break room door',24,9,'y',1,'wood')];
 return map;
}
