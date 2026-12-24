const points=list=>list.map(([x,y])=>({x,y}));
const block=(x,y,w,d,h,color,kind,name)=>({x,y,w,d,h,color,kind,name});
const wall=(x,y,w,d)=>block(x,y,w,d,1.15,0x69716c,'wall','Factory wall');
const machine=(x,y,w,d)=>block(x,y,w,d,.95,0x65736b,'machine','Machinery');
const container=(x,y,w,d,color)=>block(x,y,w,d,1.25,color,'container','Cargo');
const tree=(x,y)=>block(x,y,1,1,1.9,0x38533b,'tree','Tree');


export {points,block,wall,machine,container,tree};
