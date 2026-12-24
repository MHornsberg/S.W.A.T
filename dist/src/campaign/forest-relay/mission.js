/** Forest relay — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "forest-relay",
  "name": "Forest relay",
  "district": "Pine Ridge",
  "mapIndex": 5,
  "goal": "rescue",
  "story": "A dispatcher discovers a fragment of Vale’s voicemail linked to Pine Ridge. A survey team is stranded in the woods after losing contact with dispatch.",
  "brief": "A dispatcher discovers a fragment of Vale’s voicemail linked to Pine Ridge. A survey team is stranded in the woods after losing contact with dispatch.",
  "lead": "Rescue the survey team before proceeding with the investigation. Dense forest reduces visibility.",
  "opposition": "Isolated associates are cautious and increasingly uncertain about their role.",
  "intent": "anxious",
  "instructions": [
    "Evacuate every civilian.",
    "Keep at least one officer active.",
    "Expect a temporary fog bank."
  ],
  "outcome": "A rescued surveyor identifies a municipal archive in the Old Quarter.",
  "enemies": 4,
  "civilians": 2,
  "event": {
    "id": "blackout",
    "title": "Dense forest fog",
    "hint": "A fog bank may temporarily reduce visibility.",
    "round": 3
  },
  "eventContext": "Dispatch reports a dense fog bank entering Pine Ridge." ,
  createMap
};
