/** Depot Warrant — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "depot-warrant",
  "name": "Depot Warrant",
  "district": "Industrial Depot",
  "mapIndex": 1,
  "goal": "warrant",
  "threat": 3,
  "brief": "A priority suspect is present in the depot. Your team must apprehend that suspect alive while protecting civilians.",
  "instructions": [
    "Arrest priority suspect S1 alive.",
    "Resolve the remaining suspects.",
    "Evacuate the civilian."
  ],
  "enemies": 5,
  "civilians": 1,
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
        "urban-camo",
        "stun-module",
        "pacifier-pulse"
      ]
    },
    {
      "role": 3,
      "items": [
        "optics",
        "sentinel-precision"
      ]
    }
  ],
  "story": "Investigators have identified an intermediary in an independent fraud inquiry. Their statement is essential, and a depot employee has asked for protection.",
  "lead": "The warrant requires a live arrest of S1.",
  "opposition": "The priority suspect is defiant; others are increasingly unsure.",
  "intent": "defiant",
  "outcome": "The priority suspect is in custody and the employee is safe.",
  "event": {
    "id": "civilian-report",
    "title": "Emergency civilian report",
    "hint": "A new civilian report may amend your objectives.",
    "round": 3
  },
  "eventContext": "A depot employee calls dispatch about an additional civilian." ,
  createMap
};
