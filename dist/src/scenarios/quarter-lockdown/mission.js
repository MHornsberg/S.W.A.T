/** Quarter Lockdown — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "quarter-lockdown",
  "name": "Quarter Lockdown",
  "district": "Old Quarter",
  "mapIndex": 2,
  "goal": "lockdown",
  "threat": 4,
  "brief": "The municipal archive is under lockdown. Restore safety without losing a squad member.",
  "instructions": [
    "Resolve all suspects.",
    "Evacuate both civilians.",
    "Every officer must remain active."
  ],
  "enemies": 6,
  "civilians": 2,
  "team": [
    {
      "role": 0,
      "items": [
        "reinforced-vest"
      ]
    },
    {
      "role": 1,
      "items": [
        "stun-module"
      ]
    },
    {
      "role": 2,
      "items": [
        "medkit"
      ]
    },
    {
      "role": 5,
      "items": [
        "reinforced-vest",
        "night-camo",
        "vector-carbine"
      ]
    }
  ],
  "story": "A neighborhood dispute has escalated during a public records inspection. Residents are sheltering in the archive, and command cannot risk losing any member of the response unit.",
  "lead": "Protect the residents and preserve the whole team.",
  "opposition": "The suspects are defensive and anxious about a power failure.",
  "intent": "guarded",
  "outcome": "The quarter is secure and every officer can return to headquarters.",
  "event": {
    "id": "blackout",
    "title": "District blackout",
    "hint": "A power failure may temporarily reduce visibility.",
    "round": 3
  },
  "eventContext": "Local staff report a district power failure." ,
  createMap
};
