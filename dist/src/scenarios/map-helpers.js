/**
 * LOCATION DESIGN – håndbyggede, originale scenariekort. Alle rum, veje,
 * vægge og møbler er eksplicitte data. Intet gentaget blokmønster.
 * 41 × 41 er byens areal; den centrale bygning er missionens spilleområde.
 */
const pt=(x,y)=>({x,y});
const points=a=>a.map(([x,y])=>pt(x,y));
const o=(x,y,w,d,h,kind,name=kind,color=0x787c77)=>({x,y,w,d,h,kind,name,color});
const room=(x,y,w,d,material,name)=>({x,y,w,d,material,name});
const wall=(x,y,w,d,glass=false)=>o(x,y,w,d,1.05,glass?'glass-wall':'interior-wall','Wall');
const building=(x,y,w,d,h,name,style)=>({...o(x,y,w,d,h,undefined,name),style});
const park=(x,y,w,d,material='grass')=>({x,y,w,d,material});
const road=(x,y,w,d)=>({x,y,w,d,axis:w>d?'x':'y'});
/** Åbent tag, flere rum, synlige indgange. Døren er et gangbart felt. */
function shell(x,y,w,d,glass=false){
 const midX=x+Math.floor(w/2),midY=y+Math.floor(d/2);
 return [
  wall(x,y,midX-x,1),wall(midX+2,y,x+w-midX-2,1),
  wall(x,y+d-1,midX-x,1,glass),wall(midX+2,y+d-1,x+w-midX-2,1,glass),
  wall(x,y+1,1,midY-y-1),wall(x,midY+2,1,y+d-midY-3),
  wall(x+w-1,y+1,1,midY-y-1),wall(x+w-1,midY+2,1,y+d-midY-3)
 ];
}
/** Fælles mindre byblok ved startstedet. En sidegade og indkørsel erstatter asfaltøer. */
const base=(key,name,incident,rooms,buildings,grounds,roads,enemies,civilians,entrances)=>({
 key,name,size:41,terrain:'urban',spawn:pt(4,11),extract:pt(4,12),
 formation:points([[4,11],[5,11],[4,12],[5,12],[5,13]]),
 incident:{...incident,name},rooms,buildings:buildings.map(b=>({...b})),
 grounds:[park(0,0,9,5,'concrete'),park(0,8,9,6,'concrete'),park(0,14,9,5,'grass'),park(3,14,3,1,'cobble'),park(5,14,1,5,'cobble'),...grounds],
 roads:[...roads,road(0,5,9,3)],
 parking:[
  {x:1,y:14,w:4,d:4,bays:[{x:1,y:14,w:4,d:2},{x:1,y:16,w:4,d:2}],access:{x:5,y:16,w:4,d:2}},
  {x:6,y:9,w:2,d:3,bays:[{x:6,y:9,w:2,d:3,axis:'y'}],access:{x:6,y:8,w:2,d:1}}
 ],
 // Ankomsten foregår kun langs denne korte forbindelse fra sidegaden til pladsen.
 arrivalRoute:[{x:6.5,y:6.5},{x:6.5,y:8.5},{x:6.5,y:11}],
 crosswalks:[{x:5,y:5,w:1,d:3,axis:'y'}],
 enemyCells:points(enemies),civilianCells:points(civilians),entrances:points(entrances),coverCells:[],
 survey:{x:1,y:0,w:33,d:29},
 alternateExtract:points([[10,19],[8,12],[12,24]])
});
const staging=[
 building(1,0,3,4,4.2,'TERRACE HOUSES','historic'),
 building(5,0,2,4,2.4,'WORKSHOP','shop'),
 building(0,9,4,4,3.8,'COMMUNITY OFFICE','civic'),
 o(6,10,1,2,.75,'response-truck','Response vehicle'),
 o(2,15,2,1,.55,'vehicle','Parked car'),
 o(0,17,1,1,1.5,'tree','Tree'),
 o(7,14,1,1,1.4,'tree','Tree'),
 o(1,13,1,1,.7,'planter','Entrance planter'),
 o(5,14,1,1,.5,'public-bench','Street bench')
];
export {pt,points,o,room,wall,building,park,road,shell,base,staging};
