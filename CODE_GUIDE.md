# SWAT – Tactical Command · Kodeguide 0.20.2
Morten Hornsberg – Concept, design & development

Denne guide er skrevet til dig, der vil læse, ændre og videreudvikle spillet i VS Code.
Alle spilværdier er fiktive; spillet bruger abstrakte regelsystemer.

## Bankens regler i 0.20.0

- `scenarios/bank-hostages/mission.js`: historie, antal gidsler og missionsmål.
- `combat.js`: fjendens resolve, gidselstatus og frigivelse.
- `turns.js`: begrænsning af dialog pr. kontakt pr. runde, særskilt arrest efter surrender.
- `scenes.js`: intro med hele banken samt synlig status på figurerne.
- `main.js` og `style.css`: klikbar, kompakt gidseloversigt.

## 1. Hvor ligger koden?

```text
dist/
  index.html              HTML-entrypoint, Phaser-canvas og brugerflade
  style.css               Udseende, layout og responsive regler
  src/
    main.js               GameController: menuer, HUD, Item Store, input
    model.js              Officer, Campaign, SaveManager, ranks og XP
    gear.js               Gear-katalog, tiers, priser og filterfunktion
    training.js           Skoler, niveauer, priser og permanente bonusser
    story.js              12 kapitler, 8 scenariehistorier og historik
    weapon-art.js         Originale Canvas-illustrationer af fiktivt udstyr
    settings.js           Standardindstillinger og validering
    combat.js             MissionSimulation: friendly, enemies og civilians
    turns.js              TurnMissionSimulation: planlægning, tur og runder
    doors.js              Dørdefintioner, opslag, rumstatus og adgang
    door-art.js           Animeret dørgrafik og hit-test
    hostage-art.js        Liggende gidselgrafik og holdt/frigivet kropsstilling
    district-plan.js      Dekorativ byplan: veje, byggegrunde og grønne arealer
    vehicle-art.js        Syv bilmodeller, hjulankre, isometrisk skala og parkeringsbåse
    environment-art.js    Terræn, bygninger, veje, inventar og beplantning
    mission-events.js     Scenariehændelser og faktiske regelændringer
    operations.js         Fælles missionsintro, startafstand, beskyttelse og score
    scenarios/
      index.js           Registrering af alle otte scenarier
      bank-hostages/
        mission.js       Historie, mål, antal kontakter, hændelse
        map.js           Bankens rum, møbler og positioner
      ...                Én mappe pr. scenarie
    campaign/
      index.js           Registrering og rækkefølge af 12 kapitler
      first-response/
        mission.js       Kapitelhistorie, mål og hændelse
        map.js           Lokal kortdefinition eller tilpasning af basiskort
      ...                Én mappe pr. kapitel
    interiors.js          Kompatibilitetsmodul til bankkortet
    scenarios.js          Scenarieindhold, mål, startudstyr og rekorder
    world.js              Kort, bygninger, cover, pathfinding og grafik
    terrains.js           Fabrik, havnedok, skov, underlag og bevægelseshastighed
    enemy-ai.js           Individuel AI, beslutninger, hukommelse og adfærd
    actors.js             Proceduretegnet fallback for figurer
    sprite-actors.js       Realistiske sprite-atlas, facing, gangcyklus og positurer
    fog.js                FogOfWar, kontaktstatus og synlighed
    scenes.js             IntroScene og MissionScene (Phaser)
    audio.js              AudioFeedback: lydfeedback
  assets/                 Originale billeder og øvrige assets
  vendor/                 Phaser-bibliotek (ekstern kode)
tests/                    Automatiske tests af spilregler
```

Hver intern kildefil har danske kommentarer ved de centrale klasser, funktioner,
metoder og områder. Brug Ctrl+P til at finde en fil, Ctrl+Shift+F til at søge på
et navn, og F12 til at springe til definitionen af en funktion. Phaser i vendor
er et eksternt bibliotek; det skal ikke ændres.

## 2. Klasser, funktioner og subrutiner

| Klasse | Fil | Ansvar |
|---|---|---|
| Officer | model.js | Betjentens individuelle profil, rang, XP, inventory og loadout |
| Campaign | model.js | Hele holdet, credits, køb og forfremmelser |
| SaveManager | model.js | Gem/hent kampagne og indstillinger fra LocalStorage |
| MissionSimulation | combat.js | Regler for figurer, HP, stamina, ordrer, cover, eskortering og mål |
| TurnMissionSimulation | turns.js | Nedarver MissionSimulation; bestemmer hvornår hver side handler |
| FogOfWar | fog.js | Synlighed og senest kendte kontakter |
| IsometricWorld | world.js | Kort, koordinater og tegning |
| IntroScene / MissionScene | scenes.js | Tegner og betjener Phaser-scener |
| GameController | main.js | Binder knapper til funktioner og viser data i HTML |
| ScenarioRecords | scenarios.js | Separat scenariehistorik |
| AudioFeedback | audio.js | Lydeffekter |

En *funktion* (fx findPath) står selvstændigt eller eksporteres fra en fil.
En *metode* (fx Officer.equip) tilhører en klasse. En *subrutine* er en
afgrænset funktion/metode, som kaldes af en større rutine. En getter (fx
Officer.rank) læses som et felt, men beregnes via kode. export gør et symbol
tilgængeligt for andre moduler; import indlæser det.

Nedarvning: TurnMissionSimulation extends MissionSimulation. Den nye klasse
genbruger kamp-/bevægelsesregler, men overskriver order, tick og evaluate.
super.order() kalder basisklassens faktiske ordreudførelse.

## 3. Interfaces / datakontrakter

JavaScript har ikke TypeScripts eller C#'s formelle interface-keyword.
I dette projekt er grænsefladerne modulernes exports, klassernes offentlige
metoder og de aftalte felter i almindelige objekter.

| Objekt | Centrale felter |
|---|---|
| Officer | id, name, skill, xp, experience, service, inventory, loadout, training, missionsCompleted |
| Friendly / unit | id, officer, x, y, hp, maxHp, stamina, maxStamina, path, order, modifiers, inCover |
| Enemy | id, x, y, hp, maxHp, resolve, state, home, path, facing, brain |
| Enemy brain | mode, personality, nextDecision, lastSeen, seenAt, destination, history |
| Civilian | id, x, y, state, rescuerId, guardId, path |
| Item | id, name, slot, tier, price, stats |
| Planned order | type, target, requireSight, preview |
| Mission event | id, title, hint, round |
| Objective | title, detail, progress |

Søg efter disse objekter i constructor i combat.js og Officer i model.js.
Officer er den permanente betjent. unit er den samme betjents midlertidige
spilfigur under én mission. En enemy kan have state hostile, surrendered,
arrested eller down. Civilian state er hostage, evacuating eller safe.
Civile følges med deres rescuerId, ikke uafhængigt af betjenten.

## 4. Sådan kører en tur

1. MissionScene sender brugerens klik til TurnMissionSimulation.order().
2. Ordrer gemmes i plans; specialevner og medkit i supportPlans.
   Hver betjent har én hovedordre og én valgfri støttehandling pr. tur.
   Ordrer kan udskiftes inden Execute Turn. Spiluret er frosset.
3. Execute Turn / T kalder commitTurn(): aktiver de planlagte ordrer.
4. tick() kalder unitTick() og civilianTick() i 4 spillesekunder.
5. startEnemyTurn(): kun enemyTick() kører i 2,5 spillesekunder.
6. startNextRound(): opdatér mål, kør evt. mission-event, og planlæg igen.
7. evaluate() undersøger missionsmålene. Ved resultat stopper turen.

En tidligere ordre kan fortsætte næste runde, indtil den er gennemført
eller spilleren erstatter den. Udførelse af en ordre bruger fortsat de
samme spilregler i combat.js. Planlægning bruger ikke spillets tidsbudget.

## 5. Scenarier påvirker reglerne

missionEventFor() vælger en event; applyMissionEvent() ændrer simulationens
aktuelle data. Fra runde 3:

- Harbor Rescue: EVAC-markøren flyttes, så eskorter skal til en ny position.
- Depot Warrant: en ekstra civil oprettes i sim.civilians og skal reddes.
- Quarter Lockdown: blackout reducerer synsfelter; normaliseres i runde 6.
- Square Control: kontrolzonen flyttes, og fremgang nulstilles. Hold den
  nye zone gennem tre fulde fjendeture.

En operation, der afsluttes før hændelsen, afsluttes med sit opnåede resultat.
Kampagnemissioner arver den relevante distriktshændelse. Globale kortdata
ændres ikke; kun den aktive mission påvirkes.

## 6. Her redigerer du spillet

| Jeg vil ændre ... | Find dette |
|---|---|
| HP, hastighed, accuracy, stamina og camouflage | model.js → ITEMS og Officer.modifiers |
| Special skills | model.js → SKILLS; combat.js → skill |
| Fjendens HP og initialisering | combat.js → MissionSimulation.constructor (ENEMY) |
| Friendly / politiets handlinger | combat.js → unitTick, order, setSprint |
| Civile og eskorte | combat.js → beginEscort, civilianTick, escortFor |
| Fjenders fiktive adfærd | combat.js → enemyTick |
| Rang og fast hold ved forfremmelse | model.js → RANKS, Campaign.promote |
| Credits og priser | model.js → missionReward og ITEMS |
| XP og færdighedsniveauer | model.js → EXPERIENCE_TRACKS, trackLevel; combat.js → award |
| Turens tid og regler | turns.js → TURN_RULES, tick, startNextRound |
| Mål og plots | scenarios.js → SCENARIOS; mission-events.js → applyMissionEvent |
| Størrelse, cover og kort | world.js → SIZE, MAPS, isWalkable, findPath |
| Eye sight og fog | combat.js → canSee, canDetect, officerSight; fog.js → update |
| Knapper og menu | main.js → GameController |
| Layout, farver, mobilvisning | style.css |

## 7. Test og start spillet

Fra projektets rod:

```bash
npm test
python -m http.server 8080 --directory dist
```

Åbn http://localhost:8080. Live Server fungerer også, hvis den peger på
dist/index.html. Spillet kræver ikke en backend eller npm-installation.

tests/turns.test.js tester frosset planlægning, turorden, medkit, ændrede
missionsmål, blackout og gennemførelse af alle syv scenarier.
De eksisterende tests tester bl.a. udstyr, forfremmelse, cover, fog og escort.
Spillet gemmer kampagnen som før. Rekorder fra realtidstilstanden ligger
fortsat i den gamle lagringsnøgle, men de nye turrekorder gemmes separat.

## 8. Kompakt missionsmenu (0.8.1)

- main.js → missionHud(): bygger HUD og menu med de fem faner.
- main.js → toggleMissionMenu(), showMissionTab(), stepOfficer(): skjul/vis, skift fane og betjent.
- main.js → updateMission(): opdaterer den kompakte status, eventbesked og de eksisterende datafelter.
- scenes.js → keyDown(): M til menu, X til Move/auto, Escape lukker menu før pause.
- style.css → V0.8.1: regler for kompakt HUD og responsiv menu.

## Version 0.9.0 – de nye subrutiner

| Funktion | Fil | Formål |
|---|---|---|
| DIFFICULTIES / difficultyKey | model.js | De seks grader og migrering af gamle navne |
| Campaign.promote | model.js | Forfremmer eksisterende betjente uden at tilføje en ny |
| surfaceAt | terrains.js | Finder gulv/vej/vand/jordtype ud fra gridposition |
| terrainSpeed | terrains.js | Returnerer underlagets hastighedsfaktor |
| isWalkable / blocksSight | world.js | Adskiller gangbarhed fra sigt, fx vand |
| createEnemyBrain | enemy-ai.js | Opretter individuel tilstand og hukommelse |
| updateEnemy | enemy-ai.js | Vælger og udfører fjendens handling i fjendefasen |
| chooseResponse / waypoint | enemy-ai.js | Interne subrutiner for valg af adfærd og gyldigt felt |
| characterPose | actors.js | Beregner figurens led, skridt, retning og stilling |
| drawCharacter | actors.js | Tegner og animerer figuren med Phaser Graphics |

AI er en state machine, ikke en ekstern AI-tjeneste. Hver enemy har et brain-objekt.
MissionSimulation.enemyTick kalder updateEnemy, som bruger synlige figurer og
sidste observerede position eller vælger en anden patruljeposition. Under spillerens
planlægning er spillogikken frosset. Animation er separat fra logikken.

## Version 0.9.1 – navne og sprite-animation

- **model.js → normalizeOfficerName(value)**: validerer navne, også danske tegn.
- **Officer.rename(value)**: ændrer navnet på samme Officer-instans. Officer.toJSON og Campaign.restore gemmer og genskaber navnet.
- **main.js → GameController.renameOfficer(officerId)**: formular og SaveManager.save; afvisning af ugyldig indtastning eller fejlet gemning.
- **combat.js → MissionSimulation.walk(actor, speed, dt)**: strideDistance summerer faktisk bevægelsesafstand for sprite-animationen; walked anvendes særskilt til XP.
- **sprite-actors.js → spritePose(data)**: omsætter retning, afstand, gang og stilling til sprite-frame; registerCharacterFrames registrerer udsnittene.
- **scenes.js → MissionScene.preload/renderActor**: indlæser de to PNG-atlas, vælger frame, forankrer fødderne og skalerer grafikken. Animationerne ændrer ikke kampreglerne.


## Version 0.10.0 – udstyr, skoler og indstillinger

| Fil / symbol | Ansvar |
|---|---|
| gear.js → TIERS / ITEMS | Seks tier-navne, farver, katalog, priser og fiktive egenskaber |
| gear.js → filterGear | Filtrerer efter kategori, tier og ejerskab |
| training.js → TRAINING_COURSES | Navn, pris, niveaugrænse og bonusser pr. kursus |
| training.js → trainingPrice / restoreTraining | Beregner pris og validerer gemte kursusniveauer |
| training.js → trainingBonuses | Summerer en betjents individuelle kursusbonusser |
| model.js → Campaign.train | Kontrollerer betjent, kursus, niveau og credits; gennemfører køb |
| model.js → Officer | Kombinerer gear, erfaring og kursusbonusser i spilstatistik |
| main.js → store / academy / showSettings | Brugerflader for butik, skole og indstillinger |
| settings.js → DEFAULT_SETTINGS / normalizeSettings | Standardværdier og validering af tidligere saves |
| scenes.js → MissionScene.applySettings | Opdaterer kamera, synlighed og effekter under en mission |
| combat.js → setFogEnabled / hasSquadSight | Skelner grafisk kortafsløring fra den faktiske sigtmekanik |

Ændr en vares stats eller pris i gear.js. Alle kategorier har mindst én vare
i hver tier, og gamle item-ID'er bevares, fordi de indgår i gemte inventory-
og loadout-objekter. Gearbillederne er lokale atlas i assets; CSS viser relevante
celler. I training.js kan du ændre en skoles pris, beskrivelse og bonus pr.
niveau. Kursuskøb er individuelle kampagneopgraderinger, ikke en ny mission.
Settings gemmes separat fra kampagnesavet. Scenarierekorder ignorerer forsøg,
hvor fog har været slået fra; fjendens sigt bruger fortsat de normale regler.

## Version 0.11.0 – fortælledrevet kampagne

| Fil / symbol | Ansvar |
|---|---|
| story.js → CHAPTERS | Tolv originale kampagnekapitler: historie, mål, terræn, modstanderprofil og afslutning |
| story.js → SCENARIO_STORIES | Selvstændige fortællinger pr. scenarie-ID |
| story.js → storyContext | Forrige kapitels resultater ændrer næste missions resolve og briefing |
| story.js → restoreStory | Validerer gemt historik, beholder kun kendte gennemførte kapitler |
| model.js → Campaign.storyHistory / completed | Vedvarende historik og kampagnens afslutning |
| model.js → missionFor | Kombinerer kapiteldata, sværhedsgrad og historik |
| combat.js → MissionSimulation | Konstruerer de aktuelle mål og aktører; scenarie-ID er separat fra kapitel-ID |
| enemy-ai.js → createEnemyBrain / reactToStoryEvent | Profil fra fortællingen samt ændring ved faktiske radiohændelser |
| turns.js → startNextRound | Udløser hændelse, opdaterer mål og AI på samme tidspunkt |
| main.js → briefingContent / storyJournal / openScenarioBriefing | Fælles briefing, kampagnedossier og deployment-dialog |
| weapon-art.js → weaponArt | Yderligere Canvas-grafik i Item Store; ændrer ingen taktiske spilleværdier |

Kampagnens kapitel-ID er ikke det samme som scenarioId. Kun et eksplicit
scenarioId starter en selvstændig operation. Når en kampagnemission afsluttes,
gemmer Campaign.promote det faktiske missionsresultat og avancerer et kapitel.
Restore migrerer alle tidligere versioner; gamle resultattal opfindes ikke.
Læs briefingContent i main.js for at se, hvordan det samme dataobjekt vises
før og under missionen, og evaluate i combat.js / turns.js for selve reglerne.


## Version 0.12.0 – realistisk miljøgrafik

- **`dist/src/environment-art.js`**: `EnvironmentPainter` er den nye tegnemotor til miljøet. `cityGround()` tegner asfalt og vejafmærkning; `sidewalks()` lægger fortov omkring bygninger; `terrainGround()` vælger fabriks-, havne- og skovmaterialer.
- `facade()`, `window()`, `door()`, `building()` og `box()` tegner vægge, tage, porte og udstyr. `tree()` og `car()` henter detaljerede sprites fra prop-atlasset.
- `materialCell()` og `propCell()` udtrækker de enkelte flader og objekter. `plane()` projicerer materialer med en affin transformation.
- **`dist/src/world.js`**, `IsometricWorld.draw()`: bager miljøet én gang per geometrisk skala og indsætter Canvas-teksturen i Phaser. `destroy()` frigiver teksturen. Det gamle tegnelag fungerer som fallback.
- **`dist/src/terrains.js`** og **`world.js`**: de logiske kortdata er stadig kilden til gangbarhed, cover og synsfelt. Dekorationer giver ingen nye usynlige kollisionsfelter.
- **`dist/src/scenes.js`**: begge scener indlæser de lokale atlas med `preloadEnvironment()`.


## Scenariemotoren (version 0.13.0)

Når du vil tilføje et nyt scenarie, skal du først definere en historie i `story.js` og et scenarieobjekt i `scenarios.js` (eller et kapitel i `story.js`). Alle indsatser bruger `openingFor(mission)` i operations.js. MissionScene viser faserne og tegner ankomstanimationen, før den kalder simulationens tick. Introen ændrer ikke simulationens faktiske startpositioner eller spilur.

Kortdata: `interiors.js` er eksempel på en fiktiv bygning som spillerum med åbne rum, inventar, vægge og indgangsfelter. `world.js` har naturalCover(layout), som udleder gangbare dækninger ud fra objekternes faktiske naboer. `occupancy()` og `blocksSight()` er ansvarlige for blokering, ikke grafikken. `environment-art.js` er tegnelaget.

Civilbeskyttelse: `protectedContact()` og `unsafeShot()` er fiktive sikkerhedsregler. `combat.js` og `turns.js` kontrollerer ordren og udførelsen. Betjente kan i stedet benytte dialog, anholdelse og eskorte. `damageSummary()` holder styr på den samlede registrerede HP-skade, selv når en betjent helbredes. `scenarioScore()` belønner gode resultater og lav skade i stedet for hurtighed.


## Sådan tilføjer du et nyt scenarie

1. Kopiér fx mappen `dist/src/scenarios/bank-hostages` til et nyt, unikt ID.
2. Redigér `mission.js`: id, name, goal, enemies, civilians, instructions, story, team og event. De understøttede mål og event-typer kan ses i `combat.js` og `mission-events.js`.
3. Redigér `map.js`: ledige startpositioner (spawn/formation), evacuation (extract), rooms, buildings, enemyCells, civilianCells, entrances. Vægge og møbler er blokerede felter. Sørg for, at alle positioner kan nås.
4. Importér scenariets mission.js i `scenarios/index.js` og tilføj den til missions-arrayet. For kampagner bruges `campaign/index.js`.
5. Kør `npm test`. Åbn scenariet i browseren og kontrollér figurer, rum, indgange, fog og mål.

Kortet er en selvstændig kopi i hver mission. Spilmotoren indlæser det gennem `layoutForMission()` i world.js. Brug `map.js` i en kampagnemappe til at tilføje kapitelafhængige ændringer. Indstillinger i mission.js er fiktive spilværdier.


## Version 0.15.0 – naturlig byplan og døre

Hvert scenaries map.js indeholder `roads`, `grounds`, `parking` med `bays`, `crosswalks`, `buildings`, `rooms` og `doors`. Placér en rekvisit i dens korrekte areal, ikke i en vej. Bygningens h bestemmer den visuelle højde; w og d er det blokerede footprint. Brug patrolPoint til at placere introkøretøjet på en fri plads. Udvid det enkelte scenarie frem for den fælles grafikmotor.

- **doors.js**: `door()` skaber tærskelelementer; `initializeDoors()` opretter deres separate tilstand; `roomAt()` og `roomStatus()` finder rum og viser besøgsstatus.
- **combat.js**: `setDoorOpen()` kontrollerer optaget åbning, `doorApproach()` finder et tilstødende spillefelt og `walk()` venter på den fiktive døråbning.
- **world.js**: `blocksSight()` tager den aktuelle dørtilstand med. Gangbarhed betyder, at en figur kan passere efter åbning.
- **turns.js**: dørordrer planlægges som andre ordrer; ingen tilstand ændres under plan.
- **fog.js**: synlige døre registreres med sidst kendte tilstand; rum har separat besøgsstatus.
- **door-art.js** og **scenes.js**: dynamiske døranimationer og input fra kort. Tryk Doors/D, vælg dør, og udfør tur. **main.js** viser rum og døre under Map.
- **tests/doors-layout.test.js**: beskytter synsregler, turfase, missionslokal dørtilstand og naturlig objektplacering.


## Version 0.16.0 – byplan, målestok og direkte SWAT-intro

- `parking[].access`: synlig indkørsel som forbinder en parkeringsplads med en gade. Datadefinitioner ligger i scenariets map.js eller fælles map-helpers.js.
- `arrivalRoute`: fiktiv animationsrute med positioner i kortets koordinatsystem. Første punkt skal ligge på vejnettet, det sidste ved centeret af response-truck. Ikke en del af kampreglerne.
- `operations.js`: `openingFor()` giver tre faser; `sampleArrival()` interpolerer på ruten. `scenes.js` tegner køretøjet og betjentenes forskudte ankomst efter gangbare felter, uden at ændre simulationspositionerne permanent.
- `environment-art.js`: `cityGround()` tegner indkørsler og sammenhængende veje; facade- og bygningsfunktioner har forskellige arkitektoniske stilarter og mere naturlige etagehøjder. `obstacle()` understøtter offentlige bænke, læseborde og arkivreoler.
- `tests/city-planning.test.js`: validerer vejtilslutning, introduktionens animationsrute og møblers placering. Tests af gameplay er fortsat separate.

### Fælles bygningsbibliotek (0.17.0)
- `dist/src/asset-library.js`: modelvalg, fast farvepalet, lys og engangs-rasterisering med dybdebuffer. Ingen ændring i pathfinding, cover eller synslinjer.
- `dist/assets/kenney/city-meshes.json`: de 19 originale Kenney-modeller, konverteret fra OBJ (CC0). Meshdata er separate fra scenarier.
- En bygningsdefinition kan anvende eksempelvis `assetId: 'building-h'`, så præcis samme model genbruges på flere kort. Målene `w, d, h` kommer stadig fra kortet. Fabrikshaller og hytter beholder specialgrafik.
- `tools/import-kenney.py`: reproducerbar import af de to ZIP-pakker. Kræver Python og Pillow; selve spillet kræver kun JavaScript og browser.
- `scenes.js → shotParticle()`: genbruger sprites til korte visuelle effekter, når Effects er slået til.
