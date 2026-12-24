/** Glass Harbor — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "glass-harbor",
  "name": "Glass Harbor",
  "district": "Industrial Depot",
  "mapIndex": 1,
  "goal": "warrant",
  "story": "With Vale’s testimony and the recovered records, the final warrant has been authorized. Meridian’s coordinator is present at the freight depot and civilians are still awaiting assistance.",
  "brief": "With Vale’s testimony and the recovered records, the final warrant has been authorized. Meridian’s coordinator is present at the freight depot and civilians are still awaiting assistance.",
  "lead": "Complete the investigation by bringing the coordinator into custody and every civilian to safety.",
  "opposition": "The remaining group is under pressure; previous outcomes affect their morale. The coordinator remains a priority contact.",
  "intent": "defiant",
  "instructions": [
    "Arrest S1 alive.",
    "Resolve all remaining suspects.",
    "Evacuate every civilian."
  ],
  "outcome": "The coordinator is in custody. The records are returned to the city, Vale is safe, and the Glass Harbor investigation is closed.",
  "priorityId": 1,
  "enemies": 7,
  "civilians": 2,
  "event": {
    "id": "civilian-report",
    "title": "Emergency civilian report",
    "hint": "A new civilian report may amend your objectives.",
    "round": 3
  },
  "eventContext": "An investigator confirms another employee requires assistance." ,
  createMap
};
