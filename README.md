# S.W.A.T. – Tactical Command

**spil spillet her: https://mhornsberg.github.io/S.W.A.T/

**Version 0.20.2** · Browserbaseret taktisk strategispil · JavaScript og Phaser 3.90.0

**Koncept, design og udvikling:** Morten Hornsberg (MHornsberg)

S.W.A.T. – Tactical Command er et selvstændigt, originalt strategispil, hvor spilleren leder en specialiseret politienhed gennem en fiktiv kampagne og selvstændige missioner. Spillet kombinerer turbaseret planlægning, isometrisk grafik, individuel karakterudvikling og missionsmål, hvor redning af civile, konfliktløsning og ansvarlige beslutninger er centrale.

Spillet er udviklet til browseren med HTML, CSS og moderne JavaScript. Phaser fungerer som grafik- og spilmotor, mens spillets egne regler er implementeret i separate JavaScript-moduler. Karakterer, hændelser og spilleværdier er fiktive; spillet er ikke undervisning i virkelige politiprocedurer.

## Indhold

- [Hvad kan man i spillet?](#hvad-kan-man-i-spillet)
- [Installation og opstart](#installation-og-opstart)
- [Teknologier](#teknologier)
- [Projektets mappestruktur](#projektets-mappestruktur)
- [Systemarkitektur](#systemarkitektur)
- [Konstruktionen af JavaScript-koden](#konstruktionen-af-javascript-koden)
- [JavaScript-modulernes ansvar](#javascript-modulernes-ansvar)
- [Gemning af data](#gemning-af-data)
- [Test og kvalitetssikring](#test-og-kvalitetssikring)
- [Begrænsninger og videreudvikling](#begrænsninger-og-videreudvikling)
- [Licens og credits](#licens-og-credits)

## Hvad kan man i spillet?

### Campaign Mode

Kampagnen **Operation Glass Harbor** består af 12 sammenhængende kapitler i den fiktive by Ashport og dens omgivelser. Spilleren starter med fem betjente, der hver har individuelle egenskaber og specialiseringer.

- Fortsæt eller start en ny kampagne.
- Udvikl betjentene gennem XP, rang, træning og individuelle færdigheder.
- Optjen credits og køb udstyr i Item Store.
- Tilpas hver betjents navn, uniform, beskyttelse, udstyr og loadout.
- Følg kampagnens fortælling og tidligere missionsresultater i et dossier.
- Gennemfør nye kapitler uden automatisk at få tilføjet nye betjente til holdet.

### Scenario Mode

Spillet indeholder otte selvstændige operationer med egne kort, briefinger og missionsmål:

| Scenarie | Miljø eller fokus |
| --- | --- |
| Bank Hostages | Gidselkrise i bank med 15 registrerede gidsler |
| Harbor Rescue | Havneby og redning af civile |
| Depot Warrant | Fragtdepot og en anholdelsesmission |
| Quarter Lockdown | Bykvarter med ændrede forhold under missionen |
| Square Control | Kontrol af et markeret område |
| Silent Factory | Fabrik og indendørs operation |
| North Dock Rescue | Havnedok og evakuering |
| Pine Ridge Search | Skovmiljø og eftersøgning |

Hvert scenarie har et separat midlertidigt hold og egne resultater. Spillets seks sværhedsgrader er Rookie, Novice, Normal, Hard, Svær og Elite. Scenarierekorder påvirker ikke kampagnens erfaring, credits eller rang.

### Spilmekanik og brugerfunktioner

| Funktion | Beskrivelse |
| --- | --- |
| Turbaseret system | Spilleren planlægger ordrer, vælger Execute Turn, og spillet skifter mellem spillerens og modstanderens tur. |
| Missionsmål | Mål, status og særlige hændelser varierer efter operationen. |
| Karakterer | Individuel status, HP, stamina, specialevner, erfaring og udstyr. |
| Fiktive modstandere | Regelbaseret AI med forskellige adfærdsprofiler og tilstande. |
| Civile | Gidselstatus, frigivelse, eskorte og evakuering registreres separat. |
| Fog of War | Udforskede, synlige og ukendte områder vises forskelligt. |
| Isometrisk kort | Bygninger, veje, indrettede rum, døre, terræn og parkerede køretøjer. |
| Kamera og animation | Zoom, panorering, minikort, figurbevægelser og ankomstsekvenser. |
| Headquarters | Administration af betjente, rang, træning, credits og udstyr. |
| Indstillinger | Lyd, animationer, synsmarkering, kamera, turhastighed og sværhedsgrad. |
| Lokal gemning | Gem og fortsæt kampagnen; gem scenarierekorder og indstillinger. |

Version 0.20.2 indeholder syv forskellige personbilmodeller (sedan, hatchback, stationcar, SUV, sportscoupé, minibil og MPV), forbedret parkering og isometriske hjulkontaktpunkter. Spillets grafiske objekter og animationer kombinerer originale billeder, sprite-atlas og procedurelt tegnede miljøer.

## Installation og opstart

Spillet kræver en moderne browser med understøttelse af JavaScript ES-moduler, Canvas/WebGL og LocalStorage. Der kræves hverken database, backend, brugerkonto eller installation af npm-pakker for at spille.

### Via VS Code

1. Åbn hele projektets rodmappe i VS Code.
2. Start Live Server fra `dist/index.html`.
3. Spillet åbner i browseren.

### Via terminal (Windows, macOS eller Linux)

Stå i mappen med `package.json`. Hvis Python er installeret, kan en lokal HTTP-server startes med:

```bash
python -m http.server 8080 --directory dist
```

Åbn [http://localhost:8080](http://localhost:8080).

> `index.html` bør ikke åbnes direkte via `file://`. JavaScript-moduler og lokale ressourcer indlæses via en HTTP-server.

Ved offentlig hosting skal hele `dist/` udgives som statiske webfiler, inklusive `src/`, `assets/` og `vendor/`. Her er `dist/` selve spillets kilde- og distributionsmappe, ikke en genereret mappe, der skal ignoreres i Git.

## Teknologier

| Teknologi | Opgave i projektet |
| --- | --- |
| HTML5 | Dokumentstruktur, canvas-container og container til brugerfladen. |
| CSS3 | Farver, layout, responsive menuer, HUD og dialogvinduer. |
| JavaScript (ES Modules) | Spilregler, datamodeller, UI, hændelser, AI og animationer. |
| Phaser 3.90.0 | Grafik, scener, kamera, sprite-teksturer, input og render-loop. |
| Canvas API | Tegning af bl.a. kort, miljøer og originale udstyrsillustrationer. |
| Web Audio API | Spillets eksisterende lydeffekter og lydfeedback. |
| LocalStorage og JSON | Gemning og gendannelse af kampagne, rekorder og indstillinger. |
| Node.js og Node Test Runner | Automatiske tests af JavaScript-koden uden browsergrafik. |
| Python | Valgfri lokal webserver og hjælpeværktøj til import af grafiske aktiver. |
| Git | Versionsstyring af kode, dokumentation, tests og ressourcer. |

## Projektets mappestruktur

Projektet er opdelt efter ansvar. Herunder vises de vigtigste mapper og filer; alle missioner og enkelte hjælpefiler er ikke udfoldet i træet.

```text
S.W.A.T/
├── README.md
├── CODE_GUIDE.md
├── LICENSE
├── .gitignore
├── package.json
├── dist/
│   ├── index.html
│   ├── style.css
│   ├── src/
│   │   ├── main.js                 # GameController og HTML-brugerflade
│   │   ├── model.js                # Betjente, kampagne og gemning
│   │   ├── scenes.js               # Phaser-scener og input
│   │   ├── combat.js               # Grundlæggende spilregler
│   │   ├── turns.js                # Turbaseret planlægning og simulation
│   │   ├── world.js                # Kort, koordinater og stifinding
│   │   ├── fog.js                  # Synlighed og kontaktstatus
│   │   ├── enemy-ai.js             # Fiktiv modstanderadfærd
│   │   ├── mission-events.js       # Missionshændelser
│   │   ├── gear.js                 # Udstyr og inventar
│   │   ├── training.js             # Træning og opgraderinger
│   │   ├── story.js                # Kampagnehistorik
│   │   ├── scenarios.js            # Scenariekatalog og rekorder
│   │   ├── campaign/
│   │   │   ├── index.js            # Register over 12 kapitler
│   │   │   ├── first-response/
│   │   │   │   ├── mission.js
│   │   │   │   └── map.js
│   │   │   └── ...                 # Øvrige kapitler
│   │   ├── scenarios/
│   │   │   ├── index.js            # Register over otte scenarier
│   │   │   ├── bank-hostages/
│   │   │   │   ├── mission.js
│   │   │   │   └── map.js
│   │   │   └── ...                 # Øvrige scenarier
│   │   └── ...                     # Grafik, døre, terræn og øvrige moduler
│   ├── assets/                     # Lokale billeder, sprite-atlas og miljødata
│   ├── vendor/                     # Phaser og tilhørende licens
│   └── tactical-command-source.zip # Downloadarkiv fra spillets Credits-menu
├── tests/                          # Automatiske regressionstests
└── tools/
    └── import-kenney.py            # Hjælpeværktøj til asset-import
```

## Systemarkitektur

Projektet er opdelt i en præsentationsdel, en controller, en datamodel, en simulationsdel og en lokal lagringsdel. Opdelingen følger princippet om *separation of concerns*: hver del har sit eget ansvar. Det er en modulær arkitektur med model/controller-lignende ansvarsdeling, ikke et formelt MVC-framework.

```mermaid
flowchart TD
    H["index.html + style.css"] --> C["main.js: GameController"]
    C <--> M["model.js: Campaign, Officer"]
    C <--> S["scenes.js: Phaser-scener"]
    S --> T["turns.js: TurnMissionSimulation"]
    T --> B["combat.js: MissionSimulation"]
    B --> W["world.js: kort og stifinding"]
    B --> A["enemy-ai.js og fog.js"]
    T --> E["mission-events.js"]
    C --> R["scenarios.js og story.js"]
    R --> D["campaign/ og scenarios/: missions- og kortdata"]
    W --> G["Grafikmoduler og assets"]
    S --> G
    M --> L["LocalStorage via SaveManager"]
    R --> L
```

`GameController` koordinerer brugerfladen og de aktive scener. `MissionScene` oversætter spillerens input til handlinger i den turbaserede simulation. Simulationen opdaterer sine egne data, hvorefter scenerne tegner ændringerne og controlleren opdaterer brugerfladen. Spillets regler kan derfor testes uden at starte Phaser eller tegne grafik.

## Konstruktionen af JavaScript-koden

### 1. Indlæsning af spillet

`dist/index.html` er spillets entry point. HTML-filen indlæser CSS, den lokale Phaser-motor og hovedmodulet:

```html
<link rel="stylesheet" href="./style.css?v=0.20.2">
<script defer src="./vendor/phaser.min.js"></script>
<script type="module" src="./src/main.js?v=0.20.2"></script>
```

- `style.css` bestemmer, hvordan HTML-brugerfladen ser ud.
- `phaser.min.js` leverer den eksterne grafikmotor og den globale `Phaser`-variabel.
- `type="module"` fortæller browseren, at `main.js` er et ES-modul, der kan indlæse andre JavaScript-filer via `import`.
- `?v=0.20.2` er et versionsparameter på henvisningen, som hjælper browseren med at skelne mellem forskellige versioner af filen.

Nederst i `main.js` oprettes controlleren:

```javascript
new GameController();
```

Controllerens constructor læser gemte data og indstillinger, opretter `Phaser.Game` og starter introduktionen. Herfra bliver menuer, kampagne og missioner styret.

### 2. JavaScript ES-moduler: import og export

I stedet for at placere hele spillet i én stor `script.js` er programmet opdelt i mange `.js`-filer. Hver fil indeholder afgrænsede funktioner, klasser eller data.

Et konkret eksempel fra `model.js` er definitionen af spillets udstyrspladser:

```javascript
export const SLOTS = ['weapon', 'uniform', 'armor', 'equipment'];
```

`export` gør konstanten tilgængelig for andre filer. I `main.js` kan den anvendes gennem et import-kald (vist som et forenklet uddrag af den faktiske import):

```javascript
import { SLOTS } from './model.js';
```

`./model.js` betyder, at filen ligger i samme mappe som det modul, der importerer den. Ved import fra en overordnet mappe anvendes `../`.

Denne konstruktion betyder, at kataloger, modeller og hjælpefunktioner kan genbruges på tværs af menuer, simulation og testfiler. Ændringer foretages i det relevante modul frem for i flere kopier af samme kode.

### 3. Klasser, objekter og OOP

Projektet anvender objektorienteret programmering til bl.a. betjente, kampagner, missioner og scener. En klasse beskriver et objekts tilstand og de metoder, der kan arbejde med tilstanden.

| OOP-princip | Hvordan det bruges i spillet |
| --- | --- |
| Abstraktion | `MissionSimulation` samler spillets regler uafhængigt af grafisk visning. Andre dele kan kalde dens metoder uden selv at implementere reglerne. |
| Indkapsling | `Officer.equip()` håndterer udstyrsskift og validerer ejerskab. `SaveManager` samler gemme- og indlæsningslogikken. Dette er ansvarsmæssig indkapsling; ikke alle felter er gjort private i JavaScript. |
| Nedarvning | `TurnMissionSimulation extends MissionSimulation` genbruger grundreglerne og tilføjer turstyring. `IntroScene` og `MissionScene` nedarver fra `Phaser.Scene`. |
| Polymorfi | Phaser kalder sceneklassernes egne `create()`- og `update()`-metoder. `TurnMissionSimulation` implementerer også sin egen version af bl.a. `tick()` og `order()`. |

```mermaid
classDiagram
    Campaign "1" *-- "0..*" Officer : roster
    MissionSimulation <|-- TurnMissionSimulation
    PhaserScene <|-- IntroScene
    PhaserScene <|-- MissionScene
    MissionScene --> TurnMissionSimulation : sim
    GameController --> Campaign : campaign
    GameController --> SaveManager : gem og indlæs
    GameController --> MissionScene : koordinerer
    class Officer {
        +name
        +xp
        +inventory
        +loadout
        +equip(itemId)
        +toJSON()
    }
    class Campaign {
        +level
        +roster
        +credits
        +promote()
        +toJSON()
    }
    class TurnMissionSimulation {
        +order()
        +commitTurn()
        +tick(dt)
    }
```

JavaScript har ikke et formelt `interface`-keyword som C#. Projektets grænseflader består i stedet af eksporterede moduler, offentlige metoder og aftalte objektfelter, eksempelvis betjentens `id`, `name`, `inventory` og `loadout`.

### 4. Opbygningen af en mission

Kampagne og scenarier anvender samme grundlæggende simulationssystem, men deres indhold er adskilt. Hver mission har sin egen mappe med:

- `mission.js`: identitet, navn, historie, mål og øvrige missionsdata.
- `map.js`: funktionen `createMap()`, som opretter eller tilpasser missionens kortdata.
- `index.js` i den overordnede mappe: importerer og registrerer missionerne i det relevante katalog.

Det betyder, at missionsindholdet er data, som den fælles motor fortolker. Hver mission behøver ikke sin egen komplette spilengine. Nye kort og missioner kan udvikles i særskilte mapper, mens eksisterende moduler genbruges.

### 5. Spillets programflow og game loop

Phaser kalder `MissionScene.update()` løbende. Metoden opdaterer simulationen med `sim.tick(...)`, tegner resultatet og sender status til `GameController`. Under planlægning står simulationens spilur stille, mens renderingen stadig kan opdatere brugerfladen.

```mermaid
flowchart TD
    A["Start mission"] --> B["Opret TurnMissionSimulation"]
    B --> C["Planlæg ordrer"]
    C --> D["Execute Turn"]
    D --> E["commitTurn() aktiverer ordrer"]
    E --> F["Spillerens tur"]
    F --> G{"Missionsresultat?"}
    G -- Nej --> I["Modstanderens tur"]
    G -- Ja --> J["Resultat"]
    I --> K{"Missionsresultat?"}
    K -- Nej --> L["startNextRound()"]
    K -- Ja --> J
    L --> C
    J --> M["Kampagne eller scenarierekord opdateres"]
```

Den turbaserede klasse anvender blandt andet `order()` til at planlægge handlinger, `commitTurn()` til at aktivere dem og `tick()` til at opdatere den aktuelle fase. Det er simulationen, der afgør missionsresultatet, ikke animationerne eller HTML-brugerfladen.

### 6. Grafik og logik adskilles

`world.js` repræsenterer spilverdenen og omregner koordinater til en isometrisk visning. Kortfelter bruges til spilberegninger, mens grafikken vises med en todimensionel projektion, der giver et 2.5D-udtryk. Stifindingen benytter BFS (Breadth-First Search) til at finde en vej gennem gangbare felter.

`environment-art.js`, `vehicle-art.js`, `sprite-actors.js` og de andre grafikmoduler omsætter data til visuelle objekter. Dermed kan en grafisk ændring, f.eks. en ny bilsprite, gennemføres uden at skulle omskrive spillets missionsregler.

## JavaScript-modulernes ansvar

Alle filstier nedenfor er relative til `dist/src/`.

| Område | Fil | Funktion og ansvar |
| --- | --- | --- |
| Styring | [`main.js`](dist/src/main.js) | `GameController` – menuer, HQ, Item Store, HUD, inputbinding og missionsresultater. |
| Datamodel | [`model.js`](dist/src/model.js) | `Officer`, `Campaign`, `SaveManager`, progression, rang og datavalidering. |
| Scener | [`scenes.js`](dist/src/scenes.js) | `IntroScene`, `MissionScene`, kamera, render-loop, sprite-visning og input. |
| Simulation | [`combat.js`](dist/src/combat.js) | `MissionSimulation` – generelle spillemekanikker og tilstande. |
| Ture | [`turns.js`](dist/src/turns.js) | `TurnMissionSimulation` – planlægning, faseskift, runder og resultat. |
| Kort | [`world.js`](dist/src/world.js) | `IsometricWorld`, kortopbygning, koordinater, gangbare felter og BFS-stifinding. |
| Synlighed | [`fog.js`](dist/src/fog.js) | `FogOfWar`, synlige områder og kontaktstatus. |
| AI | [`enemy-ai.js`](dist/src/enemy-ai.js) | Fiktive modstanderes regelbaserede adfærd og tilstande. |
| Døre | [`doors.js`](dist/src/doors.js) | Dørdata, rummets status og adgangsregler. |
| Grafik | [`door-art.js`](dist/src/door-art.js) | Tegning og grafisk interaktion med døre. |
| Grafik | [`environment-art.js`](dist/src/environment-art.js) | Terræn, bygninger, veje og miljøgrafik via `EnvironmentPainter`. |
| Grafik | [`district-plan.js`](dist/src/district-plan.js) | Dekorativ, deterministisk byplan og omgivelser. |
| Grafik | [`vehicle-art.js`](dist/src/vehicle-art.js) | Bilmodeller, isometrisk placering, hjulankre og parkeringsmarkeringer. |
| Grafik | [`asset-library.js`](dist/src/asset-library.js) | Indlæsning og tegning af fælles miljøressourcer. |
| Grafik | [`actors.js`](dist/src/actors.js), [`sprite-actors.js`](dist/src/sprite-actors.js) | Tegnede figurer, sprite-frames, positurer og animation. |
| Grafik | [`hostage-art.js`](dist/src/hostage-art.js), [`weapon-art.js`](dist/src/weapon-art.js) | Visuelle fremstillinger af gidsler og fiktivt udstyr. |
| Miljø | [`terrains.js`](dist/src/terrains.js) | Terræntyper, flader og bevægelsesfaktorer i spillet. |
| Miljø | [`interiors.js`](dist/src/interiors.js), [`location-design.js`](dist/src/location-design.js) | Kompatibilitet og samling af kortdefinitioner. |
| Udstyr | [`gear.js`](dist/src/gear.js) | Udstyrskatalog, kategorier og filtrering. |
| Træning | [`training.js`](dist/src/training.js) | Kurser, niveauer, priser og bonusser. |
| Missioner | [`operations.js`](dist/src/operations.js), [`mission-events.js`](dist/src/mission-events.js) | Fælles missionsfunktioner og hændelser. |
| Historie | [`story.js`](dist/src/story.js), [`campaign/index.js`](dist/src/campaign/index.js) | Kampagnens kapitler, fortælling og historik. |
| Scenarier | [`scenarios.js`](dist/src/scenarios.js), [`scenarios/index.js`](dist/src/scenarios/index.js) | Scenariekatalog, separate hold, score og rekorder. |
| Indstillinger | [`settings.js`](dist/src/settings.js) | Standardværdier og validering af brugerindstillinger. |
| Lyd | [`audio.js`](dist/src/audio.js) | `AudioFeedback` – spillets lydfeedback. |

Yderligere detaljer om funktioner, metoder, datakontrakter og udviklingshistorik findes i [CODE_GUIDE.md](CODE_GUIDE.md).

## Gemning af data

Spillet har ingen database eller serverbaseret brugerprofil. Gemning foretages lokalt i browseren med `localStorage` og JSON.

1. `Campaign.toJSON()` og `Officer.toJSON()` omdanner objekterne til data, der kan gemmes.
2. `SaveManager.save()` serialiserer kampagnen med `JSON.stringify()`.
3. Browseren gemmer JSON-teksten i LocalStorage.
4. `SaveManager.load()` indlæser teksten, anvender `JSON.parse()` og gendanner kampagnen via `Campaign.restore()`.

| Datanøgle | Indhold |
| --- | --- |
| `tactical-command-v1` | Kampagne, roster, XP, credits, udstyr og historik. Kampagnens aktuelle dataschema er version 5. |
| `tactical-command-scenarios-v3` | Separate scenarierekorder pr. scenarie og sværhedsgrad. |
| `tc-settings` | Brugerindstillinger og præferencer. |

Når spilleren gennemfører en kampagnemission, gemmes kampagneprogressionen. Scenarier registreres separat. Browserlagringen er knyttet til browserens origin; data synkroniseres ikke automatisk mellem enheder eller forskellige hostingadresser. Rydning af browserdata kan slette gemte spil. Der er ikke et save-system midt i en igangværende mission.

## Test og kvalitetssikring

Projektets JavaScript-logik er adskilt fra Phaser-renderingen, så den kan regressionstestes med Nodes indbyggede test-runner.

Med Node.js 18 eller nyere installeret køres følgende fra projektets rod:

```bash
npm test
```

`package.json` indeholder:

```json
{
  "name": "tactical-command",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test tests/*.test.js"
  }
}
```

- `private: true` forhindrer utilsigtet npm-publicering; det gør ikke GitHub-repositoryet privat.
- `type: module` fortæller Node.js, at `.js`-filerne anvender ES-moduler.
- `scripts.test` angiver kommandoen til at køre alle testfiler under `tests/`.

| Eksempel på testfil | Hvad der testes |
| --- | --- |
| `model.test.js`, `progression.test.js` | Datamodel, erfaring og progression. |
| `turns.test.js`, `scenarios.test.js` | Turstruktur, missionsmål og scenarieflow. |
| `scenario-folders.test.js`, `story.test.js` | Registrering af missioner, kort og kampagnehistorie. |
| `city-fog.test.js`, `doors-layout.test.js` | Synlighed, kort og dørregler. |
| `gear-training-settings.test.js` | Udstyr, træning og indstillinger. |
| `vehicle-art.test.js`, `asset-library.test.js` | Køretøjernes placeringsregler og grafiske hjælpefunktioner. |

**Verificeret for version 0.20.2:** 123 automatiske tests bestået, 0 fejl. Testene kontrollerer spillets logik og relevante grafiske beregninger, men erstatter ikke manuel visuel afprøvning i en browser.

## Begrænsninger og videreudvikling

S.W.A.T. – Tactical Command er fortsat under udvikling. Version 0.20.2 er et enkeltspillerspil med isometrisk 2.5D-grafik. Der er endnu ikke online multiplayer, central database, konti, synkronisering af gemte spil eller en indbygget scenarie-editor. Bygningers ekstra etager er visuelle kulisser; de er ikke frit tilgængelige missionetager.

Arkitekturen er tilrettelagt, så nye missioner, kort, grafiske aktiver og spilfunktioner kan udvikles i særskilte moduler. Detaljer om tidligere ændringer og kodekonstruktionen findes i [CODE_GUIDE.md](CODE_GUIDE.md).

## Licens og credits

**Copyright © 2026 Morten Hornsberg (MHornsberg).**

Projektets originale kode og aktiver er source-available under vilkårene i [LICENSE](LICENSE). Spillet må spilles gratis, og kildekoden må ses og studeres. Genbrug og videreudgivelse af originalt materiale reguleres af licensens vilkår.

Tredjepartsmateriale beholder sine egne licenser:

- [Phaser 3.90.0 – MIT License](dist/vendor/PHASER-LICENSE.md).
- [Kenney City Kit (Commercial) – CC0](dist/assets/kenney/LICENSE-city.txt).
- [Kenney Smoke Particles – CC0](dist/assets/kenney/LICENSE-smoke.txt).

Koncept, originalt spildesign og udvikling: **Morten Hornsberg**.
