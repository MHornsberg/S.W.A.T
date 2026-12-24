/** UDSTYRSKATALOG. Alle stats er fiktive spilleværdier. */
export const TIERS=Object.freeze({
  common:{label:'Common',level:1,color:'#b3c0c6'},
  uncommon:{label:'Uncommon',level:2,color:'#77c997'},
  rare:{label:'Rare',level:3,color:'#79b6ff'},
  epic:{label:'Epic',level:4,color:'#c49af9'},
  elite:{label:'Elite',level:5,color:'#ff997e'},
  legendary:{label:'Legendary',level:6,color:'#f7ce75'}
});
/** Kataloget har mindst et item pr. tier i hver af de fire slots. */
export const ITEMS=[
  {id:'uniform',tier:'common',art:{atlas:'uniform',frame:0},slot:'uniform',name:'Standard uniform',price:0,description:'Standard issue',stats:{concealment:1},color:0x5683ad},
  {id:'urban-camo',tier:'uncommon',art:{atlas:'uniform',frame:1},slot:'uniform',name:'Urban camouflage',price:250,description:'25% shorter enemy detection distance',stats:{concealment:.75},color:0x9ca7a1},
  {id:'night-camo',tier:'rare',art:{atlas:'uniform',frame:2},slot:'uniform',name:'Shadow camouflage',price:480,description:'40% shorter enemy detection distance',stats:{concealment:.60},color:0x536964},
  {id:'vest',tier:'common',art:{atlas:'equipment',frame:0},slot:'armor',name:'Standard vest',price:0,description:'Standard issue',stats:{damage:1,speed:1,maxHealth:100}},
  {id:'reinforced-vest',tier:'rare',art:{atlas:'equipment',frame:2},slot:'armor',name:'Reinforced vest',price:320,description:'115 HP, 25% less damage, 8% slower movement',stats:{damage:.75,speed:.92,maxHealth:115}},
  {id:'light-vest',tier:'uncommon',art:{atlas:'equipment',frame:1},slot:'armor',name:'Lightweight vest',price:210,description:'95 HP, 12% faster movement',stats:{damage:1,speed:1.12,maxHealth:95}},
  {id:'radio',tier:'common',art:{atlas:'equipment',frame:6},slot:'equipment',name:'Standard radio',price:0,description:'Standard issue',stats:{}},
  {id:'optics',tier:'uncommon',art:{atlas:'equipment',frame:8},slot:'equipment',name:'Enhanced optics',price:180,description:'Extends the officer’s game visibility radius',stats:{vision:2}},
  {id:'medkit',tier:'uncommon',art:{atlas:'equipment',frame:7},slot:'equipment',name:'Field medical kit',price:220,description:'Restores up to 35 health once per mission',stats:{medkit:true}},
  {id:'stun-module',tier:'rare',art:{atlas:'equipment',frame:9},slot:'equipment',name:'Stun module',price:260,description:'Increases resolve loss when engaging suspects',stats:{resolveBonus:12}},
  {id:'patrol-sidearm',tier:'common',art:{atlas:'weapon',frame:0},slot:'weapon',name:'Patrol Sidearm',price:0,description:'Balanced standard-issue game weapon',stats:{weaponDamage:22,cadence:1.32,accuracy:.88,weaponRange:3.8,weaponMobility:1,weaponResolve:27}},
  {id:'swift-compact',tier:'uncommon',art:{atlas:'weapon',frame:1},slot:'weapon',name:'Swift Compact',price:280,description:'Fast attacks and light handling; lower damage per hit',stats:{weaponDamage:16,cadence:2.05,accuracy:.80,weaponRange:3.5,weaponMobility:1.09,weaponResolve:21}},
  {id:'vector-carbine',tier:'rare',art:{atlas:'weapon',frame:2},slot:'weapon',name:'Vector Carbine',price:440,description:'Higher damage with balanced precision',stats:{weaponDamage:29,cadence:1.48,accuracy:.89,weaponRange:4.2,weaponMobility:.97,weaponResolve:29}},
  {id:'sentinel-precision',tier:'epic',art:{atlas:'weapon',frame:3},slot:'weapon',name:'Sentinel Precision',price:690,description:'Powerful and accurate; slower to fire and carry',stats:{weaponDamage:38,cadence:.91,accuracy:.96,weaponRange:4.8,weaponMobility:.89,weaponResolve:25}},
  {id:'pacifier-pulse',tier:'rare',art:{atlas:'weapon',frame:6},slot:'weapon',name:'Pacifier Pulse',price:360,description:'Low HP damage, high resolve damage; favors surrender',stats:{weaponDamage:7,cadence:1.51,accuracy:.91,weaponRange:3.4,weaponMobility:1,weaponResolve:52}},
  {id:'aegis-elite',tier:'elite',art:{atlas:'weapon',frame:4},slot:'weapon',name:'Aegis Elite',price:980,description:'Premium all-round game weapon',stats:{weaponDamage:31,cadence:1.68,accuracy:.94,weaponRange:4.4,weaponMobility:.99,weaponResolve:32}},
  {id:'phantom-camo',slot:'uniform',tier:'epic',art:{atlas:'uniform',frame:3},name:'Phantom uniform',price:760,description:'45% shorter enemy detection distance',stats:{concealment:.55},color:0x5c747b},
  {id:'spectre-camo',slot:'uniform',tier:'elite',art:{atlas:'uniform',frame:4},name:'Spectre uniform',price:1120,description:'50% shorter enemy detection distance',stats:{concealment:.50},color:0x495d4c},
  {id:'eclipse-camo',slot:'uniform',tier:'legendary',art:{atlas:'uniform',frame:5},name:'Eclipse uniform',price:1850,description:'55% shorter enemy detection distance',stats:{concealment:.45},color:0x535f4c},
  {id:'vanguard-vest',slot:'armor',tier:'epic',art:{atlas:'equipment',frame:3},name:'Vanguard vest',price:670,description:'125 HP, 30% damage reduction, 4% slower',stats:{damage:.70,speed:.96,maxHealth:125}},
  {id:'guardian-vest',slot:'armor',tier:'elite',art:{atlas:'equipment',frame:4},name:'Guardian vest',price:1090,description:'135 HP, 35% damage reduction, 2% slower',stats:{damage:.65,speed:.98,maxHealth:135}},
  {id:'atlas-vest',slot:'armor',tier:'legendary',art:{atlas:'equipment',frame:5},name:'Atlas vest',price:1950,description:'145 HP, 40% damage reduction, 2% faster',stats:{damage:.60,speed:1.02,maxHealth:145}},
  {id:'relay-kit',slot:'equipment',tier:'epic',art:{atlas:'equipment',frame:9},name:'Relay support kit',price:630,description:'Increased visibility and resolve bonus',stats:{vision:2.5,resolveBonus:8}},
  {id:'sentinel-kit',slot:'equipment',tier:'elite',art:{atlas:'equipment',frame:10},name:'Sentinel field kit',price:1020,description:'Extended visibility and one-use medical kit',stats:{vision:3,medkit:true}},
  {id:'oracle-kit',slot:'equipment',tier:'legendary',art:{atlas:'equipment',frame:11},name:'Oracle support system',price:1800,description:'Visibility, medical kit and resolve bonus',stats:{vision:4,medkit:true,resolveBonus:16}},
  {id:'aurora-command',slot:'weapon',tier:'legendary',art:{atlas:'weapon',frame:5},name:'Aurora Command',price:1900,description:'Premium balanced fictional game equipment',stats:{weaponDamage:36,cadence:1.7,accuracy:.96,weaponRange:4.5,weaponMobility:1.04,weaponResolve:34}}
];

/** Sortér et udsnit af kataloget. Originale IDs og priser er bevaret. */
export function filterGear({slot='all',tier='all',ownedOnly=false,inventory=[]}={}){
  return ITEMS.filter(i=>(slot==='all'||i.slot===slot)&&(tier==='all'||i.tier===tier)&&(!ownedOnly||inventory.includes(i.id))).sort((a,b)=>TIERS[a.tier].level-TIERS[b.tier].level||a.price-b.price);
}
