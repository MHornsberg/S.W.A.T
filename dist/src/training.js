/** SKOLER: abstrakte spilbonusser, ingen virkelige træningsprocedurer. */
export const TRAINING_COURSES=[
  {id:'police-basic',name:'Police 1-on-1',price:130,maxLevel:3,description:'General officer development',effect:' +5 stamina, +3% negotiation per level',bonus:{stamina:5,negotiation:.03}},
  {id:'sniper',name:'Sniper School',price:220,maxLevel:3,description:'Precision specialization',effect:'+1.5 percentage points accuracy per level',bonus:{accuracy:.015}},
  {id:'force-entry',name:'Force Entry School',price:190,maxLevel:3,description:'Physical conditioning specialization',effect:'+4% movement speed, +4 stamina per level',bonus:{speed:.04,stamina:4}},
  {id:'swat',name:'SWAT School',price:260,maxLevel:3,description:'Team coordination and resilience',effect:'+2% protection, +5% stamina recovery, +4% support per level',bonus:{protection:.02,recovery:.05,support:.04}},
  {id:'ethics',name:'Ethics & civilian care',price:160,maxLevel:3,description:'Communication and civilian protection',effect:'+7% negotiation, improved escort speed per level',bonus:{negotiation:.07,escort:.08}}
];
export const courseFor=id=>TRAINING_COURSES.find(c=>c.id===id);
/** Pris stiger pr. gennemført niveau. Null ved fuld uddannelse. */
export const trainingPrice=(course,level)=>level>=course.maxLevel?null:course.price*(level+1);
/** Validér gamle og nye savefiler uden at ændre gamle XP eller udstyr. */
export function restoreTraining(raw){
  return Object.fromEntries(TRAINING_COURSES.map(c=>[c.id,Number.isInteger(raw?.[c.id])?Math.max(0,Math.min(c.maxLevel,raw[c.id])):0]));
}
/** Summer de permanente, individuelle kursusbonusser. */
export function trainingBonuses(training){
  const b={accuracy:0,speed:0,protection:0,stamina:0,recovery:0,support:0,negotiation:0,escort:0};
  for(const c of TRAINING_COURSES)for(const [field,amount] of Object.entries(c.bonus))b[field]+=amount*(training[c.id]||0);
  return b;
}
