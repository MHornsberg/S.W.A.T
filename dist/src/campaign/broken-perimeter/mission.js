/** Broken perimeter — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "broken-perimeter",
  "name": "Broken perimeter",
  "district": "Industrial Depot",
  "mapIndex": 1,
  "goal": "warrant",
  "story": "A judicial warrant identifies an intermediary known as S1. Their testimony could establish who ordered the falsification of city records.",
  "brief": "A judicial warrant identifies an intermediary known as S1. Their testimony could establish who ordered the falsification of city records.",
  "lead": "The intermediary must be arrested alive. Losing the witness would invalidate this operation’s central objective.",
  "opposition": "The priority contact is determined to resist; the other contacts are becoming uncertain about the intermediary’s promises.",
  "intent": "defiant",
  "instructions": [
    "Arrest priority suspect S1 alive.",
    "Resolve the remaining suspects.",
    "Evacuate every civilian."
  ],
  "outcome": "The intermediary names the organization’s coordinator and confirms a meeting in the harbor district.",
  "priorityId": 1,
  "enemies": 5,
  "civilians": 1,
  "event": {
    "id": "civilian-report",
    "title": "Emergency civilian report",
    "hint": "A new civilian report may amend your objectives.",
    "round": 3
  },
  "eventContext": "A depot employee reports another civilian awaiting help." ,
  createMap
};
