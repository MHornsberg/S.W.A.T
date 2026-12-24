/** Public record — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "public-record",
  "name": "Public record",
  "district": "Harbor District",
  "mapIndex": 0,
  "goal": "control",
  "story": "The intermediary’s statements expose a scheduled records transfer. The city has designated a public evidence collection area. Your unit must keep it available for investigators.",
  "brief": "The intermediary’s statements expose a scheduled records transfer. The city has designated a public evidence collection area. Your unit must keep it available for investigators.",
  "lead": "Maintain the assigned objective zone while the investigation team completes its work.",
  "opposition": "The opposing group is divided over whether to continue resisting or abandon the matter.",
  "intent": "unsettled",
  "instructions": [
    "Hold the marked zone for three complete enemy turns.",
    "Keep at least one officer active.",
    "The zone may change after a dispatch update."
  ],
  "outcome": "Investigators authenticate the records and discover a second location at Voss Works.",
  "control": {
    "x": 20,
    "y": 19,
    "radius": 1.45,
    "seconds": 20
  },
  "civilianCount": 0,
  "enemies": 5,
  "civilians": 0,
  "event": {
    "id": "control-transfer",
    "title": "New control zone",
    "hint": "Command may relocate the control objective.",
    "round": 3
  },
  "eventContext": "The investigation team requests a different evidence collection point." ,
  createMap
};
