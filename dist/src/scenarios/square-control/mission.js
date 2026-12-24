/** Square Control — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "square-control",
  "name": "Square Control",
  "district": "Industrial Depot",
  "mapIndex": 1,
  "goal": "control",
  "threat": 3,
  "brief": "A marked objective zone in the freight yard must be held while opposition is still active.",
  "instructions": [
    "Move at least one active officer into the marked zone.",
    "Maintain uncontested control through three complete enemy turns.",
    "You do not need to resolve all suspects."
  ],
  "enemies": 5,
  "civilians": 0,
  "control": {
    "x": 20,
    "y": 19,
    "radius": 1.45,
    "seconds": 20
  },
  "team": [
    {
      "role": 0,
      "items": [
        "reinforced-vest"
      ]
    },
    {
      "role": 4,
      "items": [
        "urban-camo",
        "optics"
      ]
    },
    {
      "role": 5,
      "items": [
        "reinforced-vest"
      ]
    }
  ],
  "story": "The city needs to reopen a freight-yard collection point for an independent evidence inspection. Dispatch has designated a temporary zone while staff prepare to resume work.",
  "lead": "Control the current zone until inspection is complete.",
  "opposition": "Opposition is fragmented, but some contacts remain defiant.",
  "intent": "defiant",
  "outcome": "The inspection area is secure and investigators resume their work.",
  "event": {
    "id": "control-transfer",
    "title": "New control zone",
    "hint": "Command may relocate the control objective.",
    "round": 3
  },
  "eventContext": "The inspection team requests a new collection point." ,
  createMap
};
