/** Harbor Rescue — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "harbor-rescue",
  "name": "Harbor Rescue",
  "district": "Harbor District",
  "mapIndex": 0,
  "goal": "rescue",
  "threat": 2,
  "brief": "Civilians are trapped inside Ashport Public Market.",
  "instructions": [
    "Evacuate all three civilians.",
    "At least one officer must remain active.",
    "You do not need to resolve every suspect."
  ],
  "enemies": 4,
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
        "medkit",
        "urban-camo",
        "pacifier-pulse"
      ]
    }
  ],
  "story": "A market organizer called dispatch after a dispute forced three residents to shelter inside the market hall. This independent operation is about bringing those people home safely.",
  "lead": "The residents have no connection to the suspects. Their safety is the only priority.",
  "opposition": "The suspects are agitated and disorganized.",
  "intent": "unsettled",
  "outcome": "All residents are reunited with their families.",
  "event": {
    "id": "evac-transfer",
    "title": "Evacuation relocated",
    "hint": "The original evacuation point may become unavailable.",
    "round": 3
  },
  "eventContext": "Market organizers report a closure at the first evacuation point." ,
  createMap
};
