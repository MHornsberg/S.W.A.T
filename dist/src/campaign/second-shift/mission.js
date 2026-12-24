/** Second shift — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "second-shift",
  "name": "Second shift",
  "district": "Abandoned Factory",
  "mapIndex": 3,
  "goal": "warrant",
  "story": "The authenticated files reveal an accounting supervisor at Voss Works who can explain Meridian’s finances. Staff have asked for protection.",
  "brief": "The authenticated files reveal an accounting supervisor at Voss Works who can explain Meridian’s finances. Staff have asked for protection.",
  "lead": "Preserve the supervisor’s testimony and bring all civilians to safety.",
  "opposition": "The supervisor’s associates are demoralized, while the priority contact remains determined.",
  "intent": "anxious",
  "instructions": [
    "Arrest S1 alive.",
    "Resolve the other suspects.",
    "Evacuate every civilian."
  ],
  "outcome": "The supervisor’s account reveals that Vale may still be alive and that a witness is waiting at North Dock.",
  "priorityId": 1,
  "enemies": 6,
  "civilians": 2,
  "event": {
    "id": "civilian-report",
    "title": "Emergency civilian report",
    "hint": "A new civilian report may amend your objectives.",
    "round": 3
  },
  "eventContext": "The accounting supervisor’s staff report another person inside." ,
  createMap
};
