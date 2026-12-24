/** Homecoming — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "homecoming",
  "name": "Homecoming",
  "district": "Old Quarter",
  "mapIndex": 2,
  "goal": "rescue",
  "story": "The recovered file identifies a building in the Old Quarter where the missing investigator has been located. Other residents are also in need of assistance.",
  "brief": "The recovered file identifies a building in the Old Quarter where the missing investigator has been located. Other residents are also in need of assistance.",
  "lead": "Return Vale and the residents safely. Their safety takes priority over arrests.",
  "opposition": "With the network exposed, some contacts are willing to give up rather than continue resisting.",
  "intent": "anxious",
  "instructions": [
    "Evacuate every civilian.",
    "Keep at least one officer active.",
    "Resolving all suspects is optional."
  ],
  "outcome": "Vale is safe and confirms the coordinator’s identity. The final warrant is issued.",
  "enemies": 7,
  "civilians": 3,
  "event": {
    "id": "blackout",
    "title": "District blackout",
    "hint": "A power failure may temporarily reduce visibility.",
    "round": 3
  },
  "eventContext": "Residents report a district power failure." ,
  createMap
};
