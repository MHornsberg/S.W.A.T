/** City lockdown — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "city-lockdown",
  "name": "City lockdown",
  "district": "Old Quarter",
  "mapIndex": 2,
  "goal": "lockdown",
  "story": "The municipal archive is closed following a dispute over altered public records. Residents are trapped nearby, and the archive staff have called for help.",
  "brief": "The municipal archive is closed following a dispute over altered public records. Residents are trapped nearby, and the archive staff have called for help.",
  "lead": "Keep the entire team safe while restoring access to the residents.",
  "opposition": "The archive associates are defensive. A district blackout makes their behavior less predictable.",
  "intent": "guarded",
  "instructions": [
    "Resolve every suspect.",
    "Evacuate every civilian.",
    "Keep all officers active."
  ],
  "outcome": "Archive records identify Meridian’s intermediary, who has been located at the freight depot.",
  "enemies": 5,
  "civilians": 2,
  "event": {
    "id": "blackout",
    "title": "District blackout",
    "hint": "A power failure may temporarily reduce visibility.",
    "round": 3
  },
  "eventContext": "Archive staff report a district power failure." ,
  createMap
};
