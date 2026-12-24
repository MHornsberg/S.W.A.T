/** North Dock Rescue — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "north-dock",
  "name": "North Dock Rescue",
  "district": "North Dock",
  "mapIndex": 4,
  "goal": "rescue",
  "threat": 3,
  "brief": "Civilians are stranded on separate cargo piers. Water blocks movement and a closed evacuation point may change your route.",
  "instructions": [
    "Evacuate all civilians.",
    "Keep at least one officer active.",
    "Use connected piers; water cannot be crossed."
  ],
  "enemies": 5,
  "civilians": 3,
  "team": [
    {
      "role": 0,
      "items": [
        "reinforced-vest"
      ]
    },
    {
      "role": 2,
      "items": [
        "medkit"
      ]
    },
    {
      "role": 3,
      "items": [
        "optics"
      ]
    }
  ],
  "story": "Dock workers have called for help after a dispute on separate cargo piers. The port authority warns that the first evacuation point may close.",
  "lead": "Bring every dock worker back to safety; the pursuit of suspects is secondary.",
  "opposition": "The contacts are restless and distrustful.",
  "intent": "unsettled",
  "outcome": "Every stranded worker has been evacuated.",
  "event": {
    "id": "evac-transfer",
    "title": "Evacuation relocated",
    "hint": "The original evacuation point may become unavailable.",
    "round": 3
  },
  "eventContext": "Port dispatch closes the first evacuation point." ,
  createMap
};
