/** Originalt håndbygget kort. Alle positioner er spilkoordinater. */
import {pt,points,o,room,wall,building,park,road,shell,base,staging} from "../map-helpers.js";
import {door} from '../../doors.js';
export function createMap(){
 const a={x:13,y:5,w:17,d:16};
 const objects=[
  ...staging,...shell(a.x,a.y,a.w,a.d,true),
  // Grocery hall – shelving, produce counters and cashier stations.
  o(15,8,2,2,.8,'produce','Produce island'),o(15,12,2,2,.8,'produce','Produce island'),
  o(19,8,2,2,.9,'shelf','Grocery aisle'),o(19,12,2,2,.9,'shelf','Grocery aisle'),
  o(23,8,2,2,.85,'shelf','Grocery aisle'),o(23,12,2,2,.85,'shelf','Grocery aisle'),
  o(15,17,2,1,.6,'checkout','Checkout'),o(18,17,2,1,.6,'checkout','Checkout'),
  o(24,17,2,1,.6,'checkout','Checkout'),
  wall(26,6,1,3),wall(26,10,1,4),o(27,6,2,1,.55,'desk','Staff office'),
  o(27,14,2,1,.75,'pallet','Stock'),o(27,17,1,1,.8,"shelf","Stock shelves"),o(15,6,1,1,.7,"planter","Fresh display"),o(23,19,1,1,.5,"waiting","Customer seating"),
  // Plaza, shops and landscaped parking area outside the market.
  building(13,0,7,3,4.8,'APARTMENTS','residential'),building(24,0,6,3,1.7,'PHARMACY','modern'),
  building(34,2,5,7,7.5,'HOTEL','residential'),building(33,12,6,5,1.6,'BAKERY','shop'),
  building(2,22,6,5,1.9,'LIBRARY','civic'),building(3,31,5,7,6.7,'RESIDENCES','residential'),
  building(16,30,7,8,1.5,'COMMUNITY HALL','civic'),building(33,30,6,8,5.7,'APARTMENTS','residential'),
  o(12,8,1,1,1.4,'tree','Tree'),o(12,16,1,1,1.4,'tree','Tree'),
  o(13,24,2,1,.7,'vehicle','Parked car'),o(17,24,2,1,.7,'van','Delivery van'),
  o(21,24,2,1,.7,'vehicle','Parked car'),o(26,24,2,1,.7,'vehicle','Parked car'),
  o(33,21,1,1,.65,'hedge','Planter'),o(36,21,2,2,.75,'cafe','Cafe terrace'),o(33,24,2,1,.5,'public-bench','Street bench'),o(39,24,1,1,1.5,'tree','Tree'),
  o(12,31,1,1,1.5,'tree','Tree'),o(26,32,1,1,1.55,'tree','Tree'),o(26,36,1,1,1.55,'tree','Tree')
 ];
 const map=base('market','Ashport Public Market',a,[
  room(14,6,15,14,'concrete','Market hall'),room(27,6,2,7,'wood','Staff office'),room(27,13,2,6,'factory','Stockroom'),
  room(14,16,12,4,'cobble','Checkouts')
 ],objects,[park(0,14,9,6),park(12,4,1,17,'concrete'),park(12,21,18,6,'concrete'),park(33,19,8,7,'concrete'),park(38,19,3,7,'grass'),park(0,30,41,11,'concrete'),park(12,30,4,11,'grass'),park(13,30,1,11,'cobble'),park(24,30,6,11,'grass'),park(24,34,6,1,'cobble')],[road(9,0,3,41),road(30,0,3,41),road(0,27,41,3),road(0,19,13,3)],
 [[17,10],[21,10],[25,10],[18,14],[22,14],[25,15],[17,19],[21,19],[27,10],[27,16],[23,18],[15,15],[24,6],[17,6]],
 [[18,11],[22,11],[25,11],[23,16],[28,18]],
 [[21,20],[21,5],[13,13],[29,13]]);
 map.parking.push({x:12,y:23,w:18,d:3,bays:[13,17,21,26].map(x=>({x:x-.5,y:23.3,w:3,d:1.9})),access:{x:22,y:26,w:2,d:1}});
 map.crosswalks.push({x:9,y:11,w:3,d:1,axis:'x'},{x:30,y:22,w:3,d:1,axis:'x'},{x:18,y:27,w:1,d:3,axis:'y'});
 map.doors=[door('market-front','Market entrance',21,20,'x',2,'glass'),door('market-rear','Stock delivery',21,5,'x',2,'steel'),door('market-west','West entrance',13,13,'y',2,'glass'),door('market-east','East entrance',29,13,'y',2,'glass'),door('market-office','Staff office door',26,9,'y',1,'wood')];
 return map;
}
