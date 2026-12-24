/** First response — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "first-response",
  "name": "First response",
  "district": "Harbor District",
  "mapIndex": 0,
  "goal": "secure",
  "story": "An urgent call from the market reports a missing investigator, Mara Vale. A frightened eyewitness is still inside the market hall. Your newly formed unit is assigned its first operation.",
  "brief": "An urgent call from the market reports a missing investigator, Mara Vale. A frightened eyewitness is still inside the market hall. Your newly formed unit is assigned its first operation.",
  "lead": "The witness may know why Vale disappeared. Protect the resident and restore safety.",
  "opposition": "Local accomplices are unsettled by the unexpected arrival of police. They are not yet acting as an organized group.",
  "intent": "unsettled",
  "instructions": [
    "Resolve every suspect.",
    "Evacuate the witness.",
    "Keep at least one officer active."
  ],
  "outcome": "The witness identifies the abandoned Voss Works factory as Vale’s last known location.",
  "enemies": 2,
  "civilians": 1,
  "event": {
    "id": "evac-transfer",
    "title": "Evacuation relocated",
    "hint": "The original evacuation point may become unavailable.",
    "round": 3
  },
  "eventContext": "Market dispatch confirms the original evacuation point must close." ,
  createMap
};
