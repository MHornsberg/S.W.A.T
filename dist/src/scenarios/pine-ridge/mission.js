/** Pine Ridge Search — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "pine-ridge",
  "name": "Pine Ridge Search",
  "district": "Pine Ridge",
  "mapIndex": 5,
  "goal": "lockdown",
  "threat": 3,
  "brief": "A search operation in dense woodland. Trees limit visibility and rough ground slows movement.",
  "instructions": [
    "Resolve all suspects.",
    "Evacuate both civilians.",
    "Every officer must remain active."
  ],
  "enemies": 5,
  "civilians": 2,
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
        "optics",
        "urban-camo"
      ]
    }
  ],
  "story": "A woodland search team lost radio contact after a confrontation at a survey site. Two civilians are missing, and poor weather is moving through the region.",
  "lead": "Find both civilians, resolve the contacts and return with the whole unit.",
  "opposition": "The opposing group is cautious and uncertain in dense fog.",
  "intent": "guarded",
  "outcome": "The missing civilians are located and the whole response team is safe.",
  "event": {
    "id": "blackout",
    "title": "Dense forest fog",
    "hint": "A fog bank may temporarily reduce visibility.",
    "round": 3
  },
  "eventContext": "Survey dispatch warns of dense fog." ,
  createMap
};
