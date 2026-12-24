/**
 * Originale, fiktive inventarillustrationer. Canvas tegner materialer, lys og
 * skygger som på et produktfoto. Ingen virkelige våbenmodeller eller mål.
 * Kun grafisk kode: ingen sammenhæng til spillets HP-, speed- eller accuracy-tal.
 */
const cache=new Map();
export function weaponArt(frame){
 if(cache.has(frame))return cache.get(frame);
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=640;const c=canvas.getContext('2d');
 const gradient=c.createRadialGradient(320,270,5,320,290,410);
 gradient.addColorStop(0,'#50626a');gradient.addColorStop(.38,'#263941');gradient.addColorStop(1,'#0a161c');c.fillStyle=gradient;c.fillRect(0,0,640,640);
 // Studio underlag: diskret struktur og blød kontaktskygge, ikke en teknisk tegning.
 let seed=frame+31;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<11500;i++){c.fillStyle=random()>.5?'rgba(255,255,255,.025)':'rgba(0,0,0,.035)';c.fillRect(random()*640,random()*640,1+random()*2,1+random()*2)}
 c.save();c.translate(320,328);c.rotate(-.16);
 const short=frame===0||frame===6,compact=frame===1, long=frame===3;const accent=frame===5?'#b0a087':frame===6?'#626c79':frame===4?'#6e7777':'#4c575c';
 if(short)c.scale(1.66,1.66);else c.scale(1.02,1.02);
 c.shadowColor='#030709';c.shadowBlur=28;c.shadowOffsetX=8;c.shadowOffsetY=16;
 c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(0,75,short?153:254,28,0,0,Math.PI*2);c.fill();
 c.shadowColor='transparent';
 const steel=(y0,y1,base=accent)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#a4a9a9');g.addColorStop(.10,base);g.addColorStop(.24,'#343c40');g.addColorStop(.46,'#555f62');g.addColorStop(.49,'#292f34');g.addColorStop(.78,'#20272b');g.addColorStop(1,'#0e161a');return g};
 const polymer=(y0,y1)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#657073');g.addColorStop(.12,'#41494b');g.addColorStop(.4,'#272e31');g.addColorStop(1,'#11191c');return g};
 const p=(coords,fill,edge='#0d151a',width=2)=>{
   c.beginPath();coords.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
 };
 const box=(x,y,w,h,fill,r=4,edge='#121b20')=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1.5;c.stroke()}};
 const line=(x,y,x2,y2,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()};
 const highlight=(x,y,x2,y2)=>line(x,y,x2,y2,'rgba(211,223,227,.38)',1.5);
 const dot=(x,y,r=3)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#192327';c.fill();c.strokeStyle='#818b8c';c.lineWidth=.9;c.stroke()};
 const textured=(x,y,w,h)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();for(let i=0;i<700;i++){const a=x+random()*w,b=y+random()*h;c.fillStyle=random()>.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.15)';c.fillRect(a,b,1.2,1.0)}c.restore()};
 if(short){
   // Compact silhouette and dark molded grip. Different finish for the fictional Pacifier.
   p([[-126,-53],[63,-53],[104,-47],[109,-12],[101,7],[20,12],[4,24],[-4,53],[-19,53],[-32,93],[-85,93],[-99,20],[-126,3]],polymer(-53,93));
   p([[-113,-67],[91,-67],[108,-57],[108,-25],[99,-18],[-124,-18],[-127,-52]],steel(-67,-18,frame===6?'#76868e':'#58666d'));
   p([[-113,-67],[91,-67],[108,-57],[-123,-57]],'#737e82','#2f3b40',1);
   box(-75,17,45,65,polymer(17,82),6);textured(-73,20,41,59);
   for(let i=0;i<5;i++)line(-70,28+i*9,-35,27+i*9,'rgba(161,170,170,.11)',1);
   box(-88,88,58,8,steel(88,96),2);
   p([[-33,10],[18,10],[16,34],[4,46],[-30,45],[-38,32]],'#111a1d','#434e50',2.2);
   line(-9,18,-13,30,'#687376',3);
   for(let i=0;i<6;i++)line(-108+i*7,-55,-108+i*7,-29,'#171f23',3);
   highlight(-110,-60,92,-60);highlight(-112,-20,93,-20);
   box(-4,-49,48,17,'#171f24',3);box(-1,-47,43,12,steel(-48,-35),2);
   box(-105,-76,17,8,polymer(-76,-68),2);box(75,-75,11,8,polymer(-75,-67),2);dot(-85,2);dot(64,-5);
   if(frame===6){box(-17,-9,43,7,'#728f98',2);box(91,-52,18,28,steel(-52,-24,'#536e7c'),2);box(-96,12,10,14,'#5e7884',2)}
 }else{
   const rear=compact?-221:-257,front=long?252:compact?192:245,bodyStart=-128,bodyEnd=compact?43:53;
   // Long-arm inventory silhouette, with differentiated stock, case, and sculpted finish.
   p([[rear,-29],[bodyStart,-39],[bodyStart,1],[-174,5],[-216,42],[rear,43]],polymer(-40,44));
   p([[rear-4,-28],[rear+9,-31],[rear+9,43],[rear-4,47]],polymer(-28,47));
   p([[-188,-14],[-133,-18],[-133,-6],[-181,9],[-213,29],[-213,14]],'#151e22','#424e50',1.2);
   box(bodyStart,-63,bodyEnd-bodyStart,77,steel(-63,14),7);
   p([[bodyStart,-62],[bodyEnd,-62],[bodyEnd+6,-53],[bodyStart+8,-49]],'#788082','#263236',1.5);
   box(-119,-45,bodyEnd+111,31,steel(-45,-14,accent),4);
   p([[-106,9],[-58,9],[-44,29],[-67,89],[-98,86],[-111,56]],polymer(9,89));textured(-97,29,30,51);
   p([[-32,12],[15,12],[30,89],[17,100],[-22,92],[-47,39]],steel(12,100,frame===5?'#97876b':'#596264'));
   for(let i=0;i<5;i++)line(-28+i*6,39,9+i*2,83,'rgba(10,18,22,.55)',2);
   p([[-60,14],[-37,14],[-41,40],[-63,52],[-84,42],[-84,29]],'#141e22','#596468',2);
   line(-56,20,-60,32,'#80898a',3);
   const shroudEnd=long?167:compact?119:172;
   box(bodyEnd-3,-54,shroudEnd-bodyEnd+3,53,polymer(-54,-1),6);
   highlight(bodyEnd+3,-49,shroudEnd-5,-49);
   for(let x=bodyEnd+9;x<shroudEnd-10;x+=19){box(x,-40,13,16,'#202b30',3);highlight(x+2,-25,x+10,-25)}
   box(shroudEnd,-38,front-shroudEnd,20,steel(-38,-18),2);box(front-8,-42,15,28,steel(-42,-14),2);
   line(shroudEnd+4,-34,front-12,-34,'#858d90',1.4);
   // Contrasting surface highlights provide depth and separate the visual variants.
   box(-87,-35,52,16,'#131d21',2);box(-82,-33,41,12,steel(-33,-21),2);
   for(let x=-108;x<bodyEnd-6;x+=16)dot(x,5,2);
   highlight(-119,-57,bodyEnd-4,-57);
   if(long){
     box(-81,-79,14,16,steel(-79,-63),2);box(10,-79,14,16,steel(-79,-63),2);
     box(-108,-99,150,25,steel(-99,-74),7);
     box(-121,-104,33,35,polymer(-104,-69),6);box(34,-105,39,36,polymer(-105,-69),6);
     highlight(-93,-96,33,-96);box(-211,36,41,6,'#616b6d',2);
   }else if(!compact){
     box(-51,-78,37,15,polymer(-78,-63),3);
     box(-50,-102,36,24,steel(-102,-78),5);box(-43,-97,22,12,'#18262c',4);highlight(-46,-100,-20,-100);
     if(frame===4||frame===5){box(66,-53,51,6,accent,2);box(-117,-12,32,5,accent,2)}
   }else{
     box(-36,-79,26,16,polymer(-79,-63),3);box(93,-65,11,11,polymer(-65,-54),2);
   }
 }
 c.restore();
 const value=canvas.toDataURL('image/png');cache.set(frame,value);return value;
}
