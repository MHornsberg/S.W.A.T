/** Bank Hostages — redigér fortælling, mål, styrker og hændelse her. */
import {createMap} from "./map.js";
export default {
  "id": "bank-hostages",
  "name": "Bank Hostages",
  "district": "Ashport Central Bank",
  "mapIndex": 6,
  "goal": "hostage",
  "threat": 4,
  "brief": "A bank robbery has become a hostage crisis. The specialist response unit is called.",
  "instructions": [
    "Rescue and evacuate all fifteen hostages.",
    "Resolve every suspect.",
    "Choose dialogue, specialist dialogue or respond to a critical demand; each suspect responds once per round. Failed dialogue can escalate the crisis.",
    "Assign different roles and protect the civilian escort; hostile suspects continue acting on their turns."
  ],
  "enemies": 6,
  "civilians": 15,
  "hostageScene": true,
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
        "pacifier-pulse"
      ]
    },
    {
      "role": 2,
      "items": [
        "medkit"
      ]
    }
  ],
  "story": "Fifteen customers and employees are being held at gunpoint inside Ashport Central Bank. All fifteen lie face down with their arms out to the sides. The SWAT unit is called when dialogue with the suspects stalls.",
  "lead": "Protect civilian lives. Resolve the incident and bring all fifteen hostages safely to the evacuation marker.",
  "opposition": "The suspects are divided and frightened. Hostages remain under guard until their captors surrender or are resolved.",
  "intent": "guarded",
  "outcome": "The bank is secured and the civilians have been reunited with their families.",
  "event": {
    "id": "hostage-release",
    "title": "Hostage release",
    "hint": "A first successful surrender through dialogue can release an additional hostage; a critical threat requires a response by the next turn.",
    "trigger": "dialogue-surrender"
  },
  "eventContext": "Dispatch reports a change in conditions." ,
  createMap
};
