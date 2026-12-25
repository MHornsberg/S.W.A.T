/** FOG OF WAR OG KONTAKTER: hvilke felter og enheder spilleren må se. */
// Mission-local fog state. 0 = unexplored, 1 = explored but not currently
// visible, 2 = current team vision. No position from the UI can reveal tiles.
import {doorAt} from './doors.js';
import {isWalkable,sectorFor} from './world.js';
/** De tre tilstande: ukendt, udforsket og aktuelt synligt. */
export const FOG={UNKNOWN:0,EXPLORED:1,VISIBLE:2};
/** Visningstekster for fjenders og civiles tilstande. */
export const CONTACT_LABELS={hostile:'Hostile',surrendered:'Surrendered',arrested:'Arrested',down:'Neutralized',hostage:'Hostage',evacuating:'Evacuating',safe:'Safe',lost:'Lost'};
/** Undersøg om en kontakt er endeligt håndteret. */
export const isResolvedContact=(state)=>['arrested','down','safe','lost'].includes(state);
// Public HUD presentation only uses visible or confirmed information.
/** Returnér kun de oplysninger om en kontakt, som spilleren har opdaget. */
export function contactStatus(sim,kind,entity){
  const known=sim.fog.known(kind,entity.id);
  const visible=sim.visibleToSquad(entity)||kind==='civilian'&&entity.state==='evacuating';
  const state=visible?entity.state:known?.state||'unknown';
  const resolved=isResolvedContact(state);
  return {state,visible,resolved,known:!!known,label:state==='unknown'?'Not located':visible||resolved?CONTACT_LABELS[state]:'Last seen: '+CONTACT_LABELS[state],
    position:visible?{x:entity.x,y:entity.y}:resolved&&known?{x:known.x,y:known.y}:null,
    targetable:visible&&!resolved};
}
/** Klasse for kortets synlige felter og senest kendte kontakter. */
export class FogOfWar {
  /** Opret grid og hukommelse af kontakter. */
  constructor(layout){this.layout=layout;this.size=layout.size;this.cells=new Uint8Array(this.size*this.size);if(layout.incident){const a=layout.incident;for(let y=a.y;y<a.y+a.d;y++)for(let x=a.x;x<a.x+a.w;x++)this.cells[y*this.size+x]=1;}this.contacts=new Map();this.doors=new Map();this.visited=new Set();this.revision=0;this.exploredCount=0;this.revealed=false}
  /** Find synlighedsstatus for et bestemt felt. */
  state(x,y){return x>=0&&y>=0&&x<this.size&&y<this.size?(this.revealed?2:this.cells[y*this.size+x]):0}
  /** Fog OFF viser hele kortet uden at overskrive den faktiske udforskningshukommelse. */
  setRevealed(value){if(this.revealed!==value){this.revealed=value;this.revision++}}
  /** Genberegn synlige felter fra aktive betjente og gem sidst kendte kontakter. */
  update(sim){
    const n=this.size,previous=this.cells,next=previous.map(v=>v===2?1:v);
    const expose=(x,y)=>{if(x>=0&&y>=0&&x<n&&y<n)next[y*n+x]=2};
    for(const u of sim.units){
      if(u.hp<=0)continue;const r=sim.officerSight(u);
      for(let y=Math.max(0,Math.floor(u.y-r));y<Math.min(n,Math.ceil(u.y+r));y++)for(let x=Math.max(0,Math.floor(u.x-r));x<Math.min(n,Math.ceil(u.x+r));x++){
        if(!isWalkable(x,y,this.layout)||!sim.inRange(u,{x:x+.5,y:y+.5},r))continue;
        expose(x,y);
        // Visible walls reveal the building facade, not the streets beyond it.
        for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]])if(!isWalkable(x+dx,y+dy,this.layout)||doorAt(this.layout,x+dx,y+dy))expose(x+dx,y+dy);
      }
      expose(Math.floor(u.x),Math.floor(u.y));this.visited.add(Math.floor(u.y)*n+Math.floor(u.x));
    }
    let changed=false,count=0;
    for(let i=0;i<next.length;i++){if(next[i]!==previous[i])changed=true;if(next[i])count++}
    this.cells=next;this.exploredCount=count;if(changed)this.revision++;
    for(const d of this.layout.doors||[])if(d.cells.some(p=>next[p.y*n+p.x]===2))this.doors.set(d.id,d.open);
    for(const [kind,list] of [['enemy',sim.enemies],['civilian',sim.civilians]])for(const e of list){
      if((sim.hasSquadSight?sim.hasSquadSight(e):sim.visibleToSquad(e))||kind==='civilian'&&e.state==='safe'){
        this.confirm(kind,e);
      }
    }
    return changed
  }
  /** Gem en bekræftet kontakts position og tilstand. */
  confirm(kind,entity){this.contacts.set(kind+entity.id,{x:entity.x,y:entity.y,state:entity.state});}
  /** Slå sidste kendte kontaktoplysninger op ved id. */
  known(kind,id){return this.contacts.get(kind+id)||null}
  /** Procent af kortet, som er udforsket. */
  get percent(){return this.revealed?100:Math.round(this.exploredCount/this.cells.length*100)}
  // Broad briefing hints, not live exact coordinates.
  /** Returnér sektorer med endnu ukendte relevante kontakter. */
  briefingSectors(sim){return [...new Set([...sim.enemies.filter(e=>!this.known('enemy',e.id)).map(e=>sectorFor(e.home.x,e.home.y)),...sim.civilians.filter(c=>!this.known('civilian',c.id)).map(c=>sectorFor(c.origin.x,c.origin.y))])].sort()}
}
