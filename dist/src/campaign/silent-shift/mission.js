/** Silent shift — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "silent-shift",
  "name": "Silent shift",
  "district": "Abandoned Factory",
  "mapIndex": 3,
  "goal": "rescue",
  "story": "The market witness describes a late-night delivery at the shuttered Voss Works. Two employees are frightened and stranded on the production floor. Records suggest they spoke to Vale.",
  "brief": "The market witness describes a late-night delivery at the shuttered Voss Works. Two employees are frightened and stranded on the production floor. Records suggest they spoke to Vale.",
  "lead": "Bring the employees out safely; their testimony matters more than clearing the entire site.",
  "opposition": "The factory associates are anxious and reluctant to confront the unit. Some are more open to surrender after a new report.",
  "intent": "anxious",
  "instructions": [
    "Evacuate every civilian, including any newly reported arrivals.",
    "Keep at least one officer active.",
    "Resolving all suspects is optional."
  ],
  "outcome": "The employees confirm that records were moved to North Dock.",
  "enemies": 3,
  "civilians": 2,
  "event": {
    "id": "civilian-report",
    "title": "Emergency civilian report",
    "hint": "A new civilian report may amend your objectives.",
    "round": 3
  },
  "eventContext": "A factory employee has reported another person inside Voss Works." ,
  createMap
};
