/** Last ferry — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "last-ferry",
  "name": "Last ferry",
  "district": "North Dock",
  "mapIndex": 4,
  "goal": "rescue",
  "story": "A protected source reports that Vale’s assistant is among several people stranded on the quays. The port authority is preparing to close the original evacuation point.",
  "brief": "A protected source reports that Vale’s assistant is among several people stranded on the quays. The port authority is preparing to close the original evacuation point.",
  "lead": "Bring the assistant and the other civilians safely to the current evacuation point.",
  "opposition": "Remaining associates are restless and distrustful of each other.",
  "intent": "unsettled",
  "instructions": [
    "Evacuate every civilian.",
    "Keep at least one officer active.",
    "Adapt to the changing evacuation point."
  ],
  "outcome": "Vale’s assistant identifies a sealed file stored near Pine Ridge.",
  "enemies": 6,
  "civilians": 3,
  "event": {
    "id": "evac-transfer",
    "title": "Evacuation relocated",
    "hint": "The original evacuation point may become unavailable.",
    "round": 3
  },
  "eventContext": "The harbor authority closes the first evacuation point." ,
  createMap
};
