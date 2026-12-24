/** Open file — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "open-file",
  "name": "Open file",
  "district": "Pine Ridge",
  "mapIndex": 5,
  "goal": "control",
  "story": "The sealed file contains the final link between Meridian and the city’s altered records. Investigators need a protected location to catalogue it.",
  "brief": "The sealed file contains the final link between Meridian and the city’s altered records. Investigators need a protected location to catalogue it.",
  "lead": "Secure the designated evidence zone and maintain it while the file is catalogued.",
  "opposition": "The opposition is fragmented and cautious after the earlier arrests.",
  "intent": "guarded",
  "instructions": [
    "Hold the marked zone for three complete enemy turns.",
    "Keep at least one officer active.",
    "Follow dispatch updates."
  ],
  "outcome": "The file establishes the coordinator’s identity and the location of Vale.",
  "control": {
    "x": 20,
    "y": 19,
    "radius": 1.45,
    "seconds": 20
  },
  "civilianCount": 0,
  "enemies": 6,
  "civilians": 0,
  "event": {
    "id": "control-transfer",
    "title": "New control zone",
    "hint": "Command may relocate the control objective.",
    "round": 3
  },
  "eventContext": "Investigators request a different file-cataloguing zone." ,
  createMap
};
