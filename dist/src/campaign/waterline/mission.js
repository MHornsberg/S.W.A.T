/** Waterline — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "waterline",
  "name": "Waterline",
  "district": "North Dock",
  "mapIndex": 4,
  "goal": "secure",
  "story": "The lead from Voss Works brings the unit to North Dock. A cargo manifest connects the missing investigator to a company called Meridian. Dock workers report a dispute over the records.",
  "brief": "The lead from Voss Works brings the unit to North Dock. A cargo manifest connects the missing investigator to a company called Meridian. Dock workers report a dispute over the records.",
  "lead": "Secure the scene and evacuate witnesses who can authenticate the manifest.",
  "opposition": "Meridian associates remain committed to resisting intervention, but their resolve changes when the harbor authority closes the original evacuation point.",
  "intent": "defiant",
  "instructions": [
    "Resolve every suspect.",
    "Evacuate every civilian.",
    "Use the current evacuation marker."
  ],
  "outcome": "The manifest points to a rural relay site where Vale’s messages were forwarded.",
  "enemies": 4,
  "civilians": 2,
  "event": {
    "id": "evac-transfer",
    "title": "Evacuation relocated",
    "hint": "The original evacuation point may become unavailable.",
    "round": 3
  },
  "eventContext": "The port authority closes the original evacuation point." ,
  createMap
};
