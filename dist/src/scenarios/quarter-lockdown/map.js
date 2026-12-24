/** Originalt håndbygget kort. Alle positioner er spilkoordinater. */
import {pt,points,o,room,wall,building,park,road,shell,base,staging} from "../map-helpers.js";
import {door} from '../../doors.js';
export function createMap(){
 const a={x:13,y:4,w:17,d:17};
 const map=base('archive','Old Quarter Municipal Archive',a,[
  room(14,5,15,15,'wood','Archive reading hall'),room(14,5,6,6,'concrete','Municipal reception'),room(24,5,5,6,'concrete','Records office'),room(14,12,7,8,'wood','Public reading room'),room(22,12,7,8,'concrete','Records storage')
 ],[
  ...staging,...shell(a.x,a.y,a.w,a.d,true),
  wall(20,5,1,4),wall(20,10,1,2),wall(14,11,6,1),wall(24,5,1,4),wall(24,10,1,2),wall(25,11,4,1),wall(21,14,1,3),wall(21,18,1,2),
  o(15,6,3,1,.7,'reception','Municipal reception'),o(25,6,3,1,.65,'desk','Records office'),o(15,9,2,1,.4,'waiting','Waiting area'),o(14,5,1,1,.6,"planter","Reception planter"),o(19,5,1,1,.6,'archive-shelf','Reception filing'),o(28,8,1,1,1,'archive-shelf','Office records'),o(28,10,1,1,.6,'planter','Office plant'),o(25,8,1,1,.6,'desk','Clerk workspace'),
  o(15,14,2,1,.6,'reading-table','Reading table'),o(18,17,2,1,.6,'reading-table','Reading table'),o(14,18,1,2,1,'archive-shelf','Reading collection'),o(24,13,3,1,1,'archive-shelf','Archive shelving'),o(24,16,3,1,1,'archive-shelf','Archive shelving'),o(24,19,3,1,1,'archive-shelf','Archive shelving'),
  // A real urban block: streetfront terraces, narrow side alleys, rear courtyards.
  building(0,19,3,3,3.0,'CORNER SHOP','shop'),building(5,19,3,3,4.0,'WEST ROW','historic'),building(13,0,4,2,3.2,'BAKER STREET','historic'),building(18,0,5,2,4.2,'TERRACED HOMES','historic'),building(25,0,4,2,3.4,'BOOKSHOP','shop'),
  building(34,1,5,7,10.5,'NORTHGATE HOTEL','modern'),
  building(34,10,6,4,2.9,'CAFE ROW','shop'),building(35,15,4,4,3.7,'TOWN HOUSES','historic'),
  building(1,23,3,4,4.5,'WEST TERRACE','historic'),building(5,23,3,3,3.5,'WEST TERRACE ANNEX','historic'),
  building(1,31,3,7,3.8,'ROW HOUSES','historic'),building(5,31,3,7,4.5,'ROW HOUSES','historic'),
  building(13,31,5,5,3.7,'MUNICIPAL HALL','civic'),building(19,31,6,6,7.7,'CIVIC OFFICES','modern'),
  building(34,31,6,4,4.7,'EAST TERRACE','historic'),building(35,36,4,4,5.3,'EAST RESIDENCES','residential'),
  // Pocket garden, forecourt and off-street bays with visible driveway to the avenue.
  o(12,7,1,1,1.5,'tree','Tree'),o(12,15,1,1,1.5,'tree','Tree'),o(12,20,1,1,.7,'hedge','Planter'),
  o(14,23,1,1,1.4,'tree','Courtyard tree'),o(17,25,1,1,1.4,'tree','Courtyard tree'),
  o(14,25,2,1,.5,'public-bench','Courtyard bench'),o(17,23,1,1,.65,'planter','Courtyard flowers'),
  o(20,24,2,1,.65,'vehicle','Parked car'),o(24,24,2,1,.65,'vehicle','Parked car'),
  o(34,21,2,1,.6,'public-bench','Park bench'),o(38,23,1,1,1.7,'tree','Tree'),
  o(35,25,1,1,1.4,'tree','Tree'),o(39,20,1,1,1.5,'tree','Tree'),o(34,24,1,1,.6,'hedge','Park planting'),
  o(14,38,1,1,1.5,'tree','Tree'),o(17,38,2,1,.5,'public-bench','Park bench'),o(24,39,1,1,1.5,'tree','Tree')
 ],[park(10,3,20,24,'concrete'),park(0,19,9,8,'grass'),park(0,21,9,1,'cobble'),park(4,19,1,8,'cobble'),park(5,0,4,5,'grass'),park(33,0,8,19,'grass'),park(33,0,1,19,'concrete'),park(13,22,6,5,'grass'),park(13,24,6,1,'cobble'),park(16,22,1,5,'cobble'),park(33,19,8,8,'grass'),park(33,22,8,1,'cobble'),park(36,19,1,8,'cobble'),park(0,30,9,11,'concrete'),park(12,30,18,11,'concrete'),park(13,37,13,4,'grass'),park(13,39,13,1,'cobble')],[road(9,0,3,41),road(30,0,3,41),road(0,27,41,3)],
 [[18,8],[22,9],[27,9],[16,13],[19,15],[23,15],[27,15],[17,18],[23,18],[28,18],[21,12],[26,8],[28,13],[20,19]],
 [[17,10],[26,10],[20,13],[25,18],[15,18]],[[21,20],[21,4],[13,12],[29,12]]);
 map.parking.push({x:19,y:23,w:8,d:3,bays:[{x:19.5,y:23.2,w:3,d:1.9},{x:23.5,y:23.2,w:3,d:1.9}],access:{x:22,y:26,w:2,d:1}});
 map.crosswalks.push({x:9,y:11,w:3,d:1,axis:'x'},{x:30,y:23,w:3,d:1,axis:'x'},{x:16,y:27,w:1,d:3,axis:'y'});
 map.doors=[door('archive-front','Public entrance',21,20,'x',2,'glass'),door('archive-back','Archive entry',21,4,'x',2,'steel'),door('archive-west','West entry',13,12,'y',2,'glass'),door('archive-east','East entry',29,12,'y',2,'glass'),door('archive-reception','Reception access',20,9,'y',1,'wood'),door('archive-office','Records office door',24,9,'y',1,'wood'),door('archive-store','Storage door',21,17,'y',1,'steel')];
 return map;
}
