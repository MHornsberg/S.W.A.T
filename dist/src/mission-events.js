/**
 * MISSION EVENTS – scenariernes dynamiske hændelser.
 * Hver hændelse har en titel, en trigger (rundenummer) og en regelændring.
 * Modulet kender ikke HTML eller Phaser og kan derfor enhedstestes i Node.
 *
 * Eksempel: evakueringszonen ændres fysisk på kortet. Det er ikke bare radiotekst.
 */
import {isWalkable, findPath, sectorFor} from './world.js';

export const EVENT_ROUND = 3;

export function missionEventFor(mission) {
  if(mission.event)return {...mission.event};
  if(mission.goal==='hostage')return {id:'dialogue-update',title:'Dialogue update',hint:'Dispatch may report a change in contact morale.',round:EVENT_ROUND};
  if (mission.goal === 'control') return {id:'control-transfer', title:'New control zone', hint:'Command may relocate the control objective.', round:EVENT_ROUND};
  if (mission.mapIndex === 0 || mission.mapIndex === 4) return {id:'evac-transfer', title:'Evacuation relocated', hint:'The original evacuation point may become unavailable.', round:EVENT_ROUND};
  if (mission.mapIndex === 1 || mission.mapIndex === 3) return {id:'civilian-report', title:'Emergency civilian report', hint:'A new civilian report may amend your objectives.', round:EVENT_ROUND};
  if (mission.mapIndex === 5) return {id:'blackout',title:'Dense forest fog',hint:'A fog bank may temporarily reduce visibility.',round:EVENT_ROUND};
  return {id:'blackout', title:'District blackout', hint:'A power failure may temporarily reduce visibility.', round:EVENT_ROUND};
}

/** Finder en gangbar, tilgængelig position på det aktuelle bykort. */
function reachable(layout, candidates, from) {
  return candidates.find(p => isWalkable(p.x,p.y,layout) && (p.x===from.x&&p.y===from.y || findPath(from,p,layout).length));
}

/** Udspiller hændelsen én gang. Returnerer en tekst, der vises i missionens radio/HUD. */
export function applyMissionEvent(sim, event) {
  const layout = sim.layout;
  switch (event.id) {
    case 'hostage-release': {
      // En fiktiv forhandlingshændelse frigiver én person, der stadig skal eskorteres.
      const c=sim.civilians.find(c=>c.state==='hostage'&&sim.activeGuard(c));
      for(const e of sim.enemies)if(e.state==='hostile')e.resolve=Math.max(1,e.resolve-8);
      if(!c)return 'Dialogue update: no remaining guarded hostages.';
      c.guardId=null;
      return 'Dispatch negotiated release of one hostage. The civilian awaits an officer for evacuation.';
    }
    case 'dialogue-update': for(const e of sim.enemies)if(e.state==='hostile')e.resolve=Math.max(15,e.resolve-16);return 'A dialogue update reduces hostile resolve. Civilian protection remains the priority.';
    case 'evac-transfer': {
      // Lokalt missionskort: det globale MAPS-array ændres aldrig.
      const next = reachable(layout, layout.alternateExtract||[{x:13,y:12},{x:12,y:6},{x:8,y:12}], layout.extract);
      if (!next) return 'Evacuation remains open; no alternate location available.';
      layout.extract = {...next};
      for (const u of sim.units) {
        // En eskortebetjent skal straks omdirigeres til den NYE EVAC-zone.
        if (u.order?.type==='escort') { u.path=[]; u.repathAt=0; }
      }
      return 'Original EVAC closed. New evacuation point in sector '+sectorFor(next.x,next.y)+'. Escort routes now use the new marker.';
    }
    case 'civilian-report': {
      const occupied = p=>sim.civilians.some(c=>Math.floor(c.x)===p.x&&Math.floor(c.y)===p.y)
        || sim.enemies.some(e=>Math.floor(e.x)===p.x&&Math.floor(e.y)===p.y)
        || sim.units.some(u=>Math.floor(u.x)===p.x&&Math.floor(u.y)===p.y);
      const next = reachable(layout,[{x:14,y:12},{x:16,y:12},{x:13,y:15},{x:4,y:12}].filter(p=>!occupied(p)),layout.spawn);
      if (!next) return 'Civilian report could not be confirmed.';
      const position={x:next.x+.5,y:next.y+.5};
      const id=Math.max(0,...sim.civilians.map(c=>c.id))+1;
      // Samme felter som de oprindelige civile; kan vælges, eskorteres og evakueres.
      sim.civilians.push({...position,origin:{...position},id,state:'hostage',path:[],rescuerId:null,waiting:false,regrouping:false,repathAt:0,guardId:null});
      sim.mission.civilianCount=sim.civilians.length;
      return 'Civilian C'+id+' reported in sector '+sectorFor(next.x,next.y)+'. The mission now requires one additional evacuation.';
    }
    case 'blackout':
      // Synsfelterne reduceres faktisk i både spillerens fog og fjendens perception.
      sim.blackoutUntil=sim.round+3;
      return (layout.terrain==='woodland'?'Fog bank':'Power failure')+': officer sight −35%; enemy detection −25%. Visibility returns at round '+sim.blackoutUntil+'.';
    case 'control-transfer': {
      const current=sim.mission.control;
      const next=reachable(layout,[{x:19,y:20},{x:19,y:15},{x:13,y:19}].filter(p=>p.x!==current.x||p.y!==current.y),current);
      if(!next)return 'Control zone remains in place.';
      sim.mission.control={...current,...next};
      sim.controlRounds=0;sim.controlTime=0;sim.controlRoundValid=false;
      return 'Command assigned a new control zone in sector '+sectorFor(next.x,next.y)+'. Hold it for three complete enemy turns.';
    }
    default: return '';
  }
}
