/** GIDSLER – original, ikke-grafisk 2.5D-figur på gulvet.
 * Kroppens dele er projekteret i samme retning som kortets isometriske akser.
 * Kun illustration: status kommer fra combat.js; ingen ændringer i syn eller AI.
 */
const outfits=[
 [0x526372,0x353c46,0x9b6b52,0x392b24],
 [0x815b52,0x383c46,0xd3a084,0x423629],
 [0x8c9188,0x2d3948,0xaa7860,0x352a26],
 [0x5a766e,0x514d45,0xe3b59b,0x71503b],
 [0x9a8b76,0x333943,0x86563d,0x2b221d],
 [0x575467,0x464d51,0xc38d70,0x463529]
];
export function hostagePose(id,status){
 if(status!=='held'&&status!=='released')return 'standing';
 return status==='held'?'prone':'standing';
}
export function drawProneHostage(g,id,time=0,guard=false){
 const [shirt,trousers,skin,hair]=guard?[0x486076,0x26323e,0xb88a71,0x312c29]:outfits[(id-1)%outfits.length];
 const a=[.40,-.44,2.73,-2.70][(id-1)%4],co=Math.cos(a),si=Math.sin(a);
 const xy=(x,y)=>({x:x*co-y*si,y:x*si+y*co});
 const circle=(x,y,r,color)=>{const p=xy(x,y);g.fillStyle(color,1).fillCircle(p.x,p.y,r)};
 const stroke=(x,y,X,Y,w,color)=>{const p=xy(x,y),q=xy(X,Y);g.lineStyle(w,color,1).lineBetween(p.x,p.y,q.x,q.y);circle(x,y,w/2,color);circle(X,Y,w/2,color)};
 const poly=(ps,color)=>{g.fillStyle(color,1).fillPoints(ps.map(([x,y])=>xy(x,y)),true)};
 const shade=(n,k)=>((Math.round((n>>16)*k)&255)<<16)|((Math.round(((n>>8)&255)*k)&255)<<8)|(Math.round((n&255)*k)&255);
 // Contact shadow, legs/trousers and shoes.
 for(let x=-15;x<=16;x+=5){const p=xy(x,1.3);g.fillStyle(0x121a1c,.17).fillEllipse(p.x+1,p.y+2,12,10)}
 stroke(-3,-3,-12,-4,5.6,trousers);stroke(-12,-4,-18,-3,4.6,shade(trousers,.88));
 stroke(-3,3,-12,4,5.6,shade(trousers,1.14));stroke(-12,4,-18,5,4.5,trousers);
 stroke(-18,-3,-21,-3,4.4,0x22272b);stroke(-18,5,-21,5,4.4,0x282b2e);
 // Torso, shoulder line and clothing seams; small breathing sway, no locomotion.
 const breath=Math.sin(time*2.7+id)*.35;
 poly([[-5,-4],[2,-6],[8,-5.5],[10,-3],[10,3],[8,5.5],[2,6],[-5,4]],shade(shirt,.73));
 poly([[-4,-3],[2,-5],[8,-4.5],[9,-2],[9,2],[8,4.5],[2,5],[-4,3]],shirt);
 stroke(-4,0,7,breath,1,shade(shirt,1.2));
 // Both arms extend sideways, perpendicular to the body, on the floor.
 stroke(6,-4,6,-12,4.9,shade(shirt,.9));stroke(6,-12,6,-19,3.8,skin);
 stroke(6,4,6,12,4.8,shirt);stroke(6,12,6,19,3.8,shade(skin,1.04));
 circle(6,-20,2.2,skin);circle(6,20,2.2,skin);
 stroke(9,0,12,0,3.8,skin);
 // Head in profile, hair, ear – distinctive from a neutralized enemy.
 circle(14,0,4.4,hair);circle(15.7,1.15,3.3,skin);circle(14.5,3.2,1.3,shade(skin,.89));
 poly([[11,-3],[14,-4],[17,-2],[17,-.5],[13,0],[11,1]],hair);
}
