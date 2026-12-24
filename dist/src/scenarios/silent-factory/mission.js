/** Silent Factory — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "silent-factory",
  "name": "Silent Factory",
  "district": "Abandoned Factory",
  "mapIndex": 3,
  "goal": "warrant",
  "threat": 3,
  "brief": "A priority suspect is hiding in a shuttered factory. Navigate the actual production floor, loading bay and machinery.",
  "instructions": [
    "Arrest priority suspect S1 alive.",
    "Resolve remaining suspects.",
    "Evacuate the civilians."
  ],
  "enemies": 5,
  "civilians": 2,
  "priorityId": 1,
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
        "pacifier-pulse"
      ]
    },
    {
      "role": 2,
      "items": [
        "medkit"
      ]
    }
  ],
  "story": "A former factory manager has been named in an inquiry into falsified employment records. Two former staff members are trapped in the shuttered building.",
  "lead": "Recover their testimony by arresting S1 alive and evacuating the staff.",
  "opposition": "The associates are anxious, especially after further civilian reports.",
  "intent": "anxious",
  "outcome": "The manager is in custody; the staff can give their statements safely.",
  "event": {
    "id": "civilian-report",
    "title": "Emergency civilian report",
    "hint": "A new civilian report may amend your objectives.",
    "round": 3
  },
  "eventContext": "A former staff member reports an additional person inside." ,
  createMap
};
