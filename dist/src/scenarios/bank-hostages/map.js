/** Originale, fiktive miljødata. Vægge og møbler er både grafik og geometri. */
import {door} from '../../doors.js';
const points=list=>list.map(([x,y])=>({x,y}));
const obj=(x,y,w,d,h,kind,name)=>({x,y,w,d,h,kind,name,color:0x777e79});
const wall=(x,y,w,d)=>obj(x,y,w,d,.9,'interior-wall','Wall');
const desk=(x,y,w=2,d=1)=>obj(x,y,w,d,.55,'desk','Office desk');
const teller=(x,y,w=3,d=1)=>obj(x,y,w,d,.7,'teller','Service counter');
const bench=(x,y)=>obj(x,y,2,1,.42,'bench','Seating');
/** Bankens originale spilbygning: åbent tag, indrettet lobby, service, kontor og arkiv. */
export function createMap(){
 return {name:"Ashport Central Bank",key:"bank",size:36,terrain:'urban',spawn:{x:4,y:23},extract:{x:3,y:24},
 formation:points([[4,23],[5,23],[4,24],[5,24],[6,24]]),
 incident:{x:10,y:5,w:15,d:15,name:'Ashport Central Bank'},
 rooms:[{x:11,y:6,w:13,d:13,material:'cobble',name:'BANK LOBBY'},{x:11,y:6,w:5,d:5,material:'wood',name:'OFFICES'},{x:18,y:6,w:6,d:5,material:'factory',name:'SECURE STORAGE'},{x:11,y:12,w:13,d:7,material:'concrete',name:'CUSTOMER SERVICES'}],
 entrances:points([[17,19],[17,5]]),
 // Roads, sidewalks, garden beds and parking bays are authored on the same map.
 roads:[{x:7,y:0,w:3,d:36,axis:'y'},{x:26,y:0,w:3,d:36,axis:'y'},{x:0,y:2,w:36,d:3,axis:'x'},{x:0,y:26,w:36,d:3,axis:'x'}],
 grounds:[
  {x:0,y:5,w:7,d:14,material:'cobble'},{x:10,y:5,w:16,d:21,material:'cobble'},
  {x:0,y:19,w:7,d:7,material:'grass'},{x:1,y:20,w:6,d:6,material:'concrete'},
  {x:29,y:5,w:7,d:21,material:'cobble'},{x:0,y:29,w:7,d:7,material:'grass'},
  {x:10,y:29,w:16,d:7,material:'grass'},{x:29,y:29,w:7,d:7,material:'cobble'},
  {x:10,y:21,w:7,d:4,material:'grass'},{x:18,y:21,w:7,d:2,material:'grass'},
  // Parkstier og små, beplantede byrum – ikke tilfældige objekter i gaderne.
  {x:10,y:29,w:5,d:7,material:'grass'},{x:10,y:32,w:5,d:1,material:'cobble'},
  {x:13,y:29,w:1,d:7,material:'cobble'},{x:10,y:0,w:16,d:2,material:'grass'},
  {x:10,y:1,w:16,d:1,material:'cobble'},{x:21,y:29,w:5,d:7,material:'grass'},
  {x:22,y:29,w:1,d:7,material:'cobble'}
 ],
 parking:[
  {x:1,y:20,w:6,d:5,bays:[{x:1,y:20,w:3,d:2},{x:4,y:20,w:3,d:2},{x:1,y:22,w:3,d:2}],access:{x:6,y:20,w:1,d:2}},
  {x:10,y:24,w:7,d:2,bays:[{x:10,y:24,w:3,d:2},{x:14,y:24,w:3,d:2}],access:{x:13,y:26,w:1,d:.1}},
  {x:29,y:22,w:6,d:4,bays:[{x:29,y:22,w:3,d:2},{x:32,y:22,w:3,d:2}],access:{x:29,y:24,w:2,d:1}}
 ],
 arrivalRoute:[{x:8.5,y:20.5},{x:6,y:20.5}],
 crosswalks:[{x:7,y:24,w:3,d:1,axis:'x'},{x:26,y:20,w:3,d:1,axis:'x'},{x:17,y:26,w:1,d:3,axis:'y'}],
 doors:[
   door('bank-front','Main entrance',17,19,'x',1,'glass'),
   door('bank-rear','Staff entrance',17,5,'x',1,'steel'),
   door('bank-office','Office door',14,10,'x',1,'wood'),
   door('bank-storage','Secure storage door',20,10,'x',2,'steel')
 ],
 buildings:[wall(10,5,7,1),wall(18,5,7,1),wall(10,6,1,13),wall(24,6,1,13),wall(10,19,7,1),wall(18,19,7,1),
 wall(16,6,1,5),wall(11,10,3,1),wall(15,10,1,1),wall(18,6,1,4),wall(18,10,2,1),wall(22,10,2,1),
 desk(12,7),desk(12,12),obj(11,6,1,1,.75,"shelf","Office records"),obj(23,6,1,1,.75,"shelf","Secure records"),obj(11,14,1,1,.5,"planter","Lobby planter"),obj(23,17,1,1,.5,"planter","Lobby planter"),teller(15,13,3),teller(19,13,3),bench(12,16),bench(21,16),
 obj(20,7,3,2,1,'vault','Vault'),obj(5,20,2,1,.7,'vehicle','Response vehicle'),
 obj(1,20,2,1,.7,'vehicle','Parked car'),obj(10,24,2,1,.7,'vehicle','Parked car'),obj(14,24,2,1,.7,'vehicle','Parked car'),
 obj(29,22,2,1,.7,'vehicle','Parked car'),obj(32,22,2,1,.7,'van','Delivery van'),
 obj(10,22,1,1,1.3,'tree','Tree'),obj(14,22,1,1,1.5,'tree','Tree'),obj(19,22,1,1,.65,'hedge','Garden bed'),obj(23,21,1,1,1.4,'tree','Tree'),
 obj(0,19,1,1,1.2,'tree','Tree'),obj(1,25,1,1,.6,'hedge','Planting'),obj(25,11,1,1,.6,'planter','Sidewalk planter'),obj(25,16,1,1,.6,'planter','Sidewalk planter'),
 obj(12,30,1,1,1.5,'tree','Tree'),obj(15,34,1,1,1.5,'tree','Tree'),obj(23,33,1,1,1.3,'tree','Tree'),
 obj(10,30,1,1,.65,'hedge','Park planting'),obj(10,34,1,1,1.4,'tree','Tree'),obj(11,33,2,1,.5,'public-bench','Park bench'),
 obj(24,30,1,1,1.4,'tree','Tree'),obj(23,34,2,1,.5,'public-bench','Park bench'),obj(25,35,1,1,.65,'hedge','Garden bed'),
 obj(12,0,1,1,1.4,'tree','Street tree'),obj(18,0,1,1,1.5,'tree','Street tree'),obj(23,0,1,1,1.2,'tree','Street tree'),
 obj(0,1,1,1,1.3,'tree','Street tree'),obj(33,0,1,1,1.5,'tree','Street tree'),
 desk(15,7,1,1),bench(12,17),obj(23,11,1,1,.5,'planter','Service planter'),
 {x:1,y:6,w:5,d:5,h:12.5,color:0x718189,name:'OFFICE TOWER',style:'modern'},
 {x:1,y:13,w:5,d:5,h:3.3,color:0x796f63,name:'HIGH STREET SHOPS',style:'residential'},
 {x:19,y:23,w:6,d:3,h:2.1,color:0x838981,name:'CAFE AND OFFICES',style:'shop'},
 {x:30,y:6,w:5,d:6,h:15.8,color:0x72828c,name:'MERIDIAN TOWER',style:'modern'},
 {x:30,y:14,w:5,d:5,h:4.7,color:0x89756a,name:'HOTEL',style:'residential'},
 {x:1,y:30,w:5,d:5,h:4.2,color:0x826b5f,name:'APARTMENTS',style:'residential'},
 {x:16,y:30,w:5,d:4,h:2.3,color:0x85867b,name:'COMMUNITY CENTER',style:'civic'},
 {x:30,y:30,w:5,d:5,h:9.2,color:0x778893,name:'OFFICES',style:'modern'}],
 enemyCells:points([[13,15],[19,15],[22,12],[14,9],[19,8],[21,18],[17,8],[23,18],[12,18],[23,14],[18,17]]),
 civilianCells:points([[12,14],[14,14],[16,14],[18,14],[20,14],[22,14],[15,16],[17,16],[19,16],[22,15],[14,12],[16,12],[18,12],[20,12],[15,18]]),coverCells:[]};
}
