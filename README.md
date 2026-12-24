# SWAT – Tactical Command

**Version 0.20.2** — et selvstændigt, originalt browserspil med Tactical Strategy-perspektiv i JavaScript. Spillets kamp, evner og figurer er fiktive, abstrakte mekanikker; de er ikke en simulation af virkelige politiprocedurer.

## Nyt i version 0.20.2 – flere personbiler

- Syv forskellige karrosserier: sedan, hatchback, stationcar, SUV, sportscoupé, minibil og MPV.
- Seks nye originale, transparente sprites i `assets/passenger-vehicles.png`; hver model har egne målte hjulankre og proportioner.
- Fast fordeling på bykortene; vælg evt. en bestemt model med feltet `model` på en bil i scenariets map.js. Varevogne og SWAT-transport bevares.
- Parkeringsbåse fortsat tilpasset bilen; eksisterende antal køretøjer, kollisionsfelter og spillogik uændret.

## Nyt i version 0.20.1 – køretøjer og parkering

- Fælles grundplan for bil, varebil, SWAT-køretøj og parkeringsmarkeringer.
- Hjulenes kontaktpunkter er kalibreret til kortets isometriske projektion; skyggen er forankret under karrosseriet. Varevogne følger båsenes retning.
- Parkeringsmarkeringer følger køretøjets proportioner, uden at ændre missionens logiske grid.
- Se `vehicle-art.js`, `environment-art.js` og `scenes.js`; nye regressionstests i `tests/vehicle-art.test.js`.

## Nyt i version 0.20.0 – Bank Hostages: beslutninger og modstand

- Bankens 15 registrerede gidsler har en fast statusoversigt, også med fog-of-war. Oversigten åbner Contacts. Introen viser hele banken og afventer Continue.
- Fjendtlige mistænkte afviser direkte anholdelse. Forhandling og faktisk anholdelse er separate handlinger. Modstand varierer med sværhedsgrad og person; hver mistænkt kan kun behandles én gang pr. runde med dialog.
- Forhandlere har større dialogbonus. De øvrige betjente kan få selvstændige opgaver. Fjendens tur kan ikke springes over ved at gentage samme handling.
- Kode: `turns.js` (ordrer og runder), `combat.js` (modstand, tilstande), `main.js` (statusoversigt), `scenes.js` (intro og labels). Ændringerne gælder bankmissionen; øvrige scenarier bevarer deres regler.

## Nyt i version 0.19.0 – Bank Hostages

- Bankens eget scenarie indeholder 15 individuelle gidsler: 12 ligger på gulvet og tre sidder på hug, med forskellige beklædninger og små animationer.
- Tilbageholdte gidsler er knyttet til mistænkte. Efter en frigivelse afventer de en betjent; de løber aldrig selv til EVAC. Alle 15 skal være evakueret for at vinde.
- I runde tre kan en fiktiv dialoghændelse frigive ét gidsel; det skal stadig eskorteres.
- Introen viser gidselkrisen i bankens interiør. Den er en filmisk oversigt, ikke en ændring af fog-of-war i det efterfølgende spil.
- Se `hostage-art.js`, `combat.js` og `scenarios/bank-hostages/` for grafik, tilstande og missionens data.

## Nyt i version 0.18.0 – sammenhængende bykvarterer

- Fælles deterministisk byplan i `district-plan.js`: fortsatte gader, byggegrunde, gårdrum, stier, beplantning og gadelys uden for det spilbare kort.
- Originale historiske facader, sadeltage, varierede højder, mere nedtonede døre og et tydeligere snit af interiøret. Bygninger og inventar er stabile ved genindlæsning.
- Old Quarter har nye byggegrunde; terræn, kamera og bevægelsessprites er forbedret. Baggrundsobjekter ændrer ikke regler, sigtelinjer eller missionernes grænser.
- Alle scenariemapper og kampagnemissioner er bevaret. Kør `npm test` for regressionstest.

## Nyt i version 0.16.0 – gennemarbejdet bymiljø og direkte SWAT-ankomst

- Ny arkitektur med rækkehuse, sadeltage, butiksskilte, kontortårne, forskellig vinduesrytme og mere ensartet skala mellem figurer, døre, biler og bygninger.
- Parkeringsarealer har konkrete indkørsler til vejnettet. Old Quarter har nye, indrettede gårdrum og særskilte læseborde, arkivreoler og udendørs bænke. De tre øvrige bykort har også forbedrede forbindelser og materialer.
- Byen fortsætter visuelt uden for den spilbare kortgrænse; de ekstra bygninger udenfor er baggrund, ikke nye spilfelter.
- Alle missioner starter direkte med SWAT-briefing, ankomst og klar til ordrer. Ingen separat patruljebilscene. På bykort følger bilen den angivne rute og figurerne vises enkeltvis på gangbare felter. På øvrige terræner står transporten allerede ved startstedet. Animationen ændrer ikke simulationens faktiske startpositioner.
- Mobil navigation har sin egen række til lokationsnavnet, så knapperne ikke bliver afskåret.

## Nyt i version 0.15.0 – bydesign, rum og fungerende døre

- De fire bymiljøer har håndplacerede bygninger, sammenhængende veje, fortove, parkeringsfelter og beplantning. Bankens område er udvidet til 36 × 36, med både lave servicebygninger, boligblokke, kontortårne, grønne arealer, stier og inventar. Bygningernes højder varierer visuelt, men der er ikke adgang til flere etager.
- Døre kan åbnes/lukkes med **D** eller **Doors** og et klik på en dør. Menu → Map viser kendte døre og rumstatus. I planfasen køsættes ordren; den udføres på spillerens tur. En lukket dør blokerer sigtelinjen, og figurer åbner automatisk døre på deres valgte rute. En optaget dør kan ikke lukkes.
- Dørdata ligger i kortets egen map.js, spilregler i doors.js og combat.js, og animationer i door-art.js. Alle indendørs missioner bruger det fælles system. Rum og døres tilstand er missionslokal.
- Kortet er fortsat original 2.5D-grafik; etager på omgivende bygninger er kulisser, og introens ankomst er en kort animation.

## Nyt i version 0.14.0: egne scenariemapper og indendørs missioner

- Hvert af de otte scenarier ligger i `dist/src/scenarios/<id>/`. Hvert kampagnekapitel ligger i `dist/src/campaign/<id>/` (12 kapitler). Redigér `mission.js` for historie, mål, antal personer, profil og hændelse; redigér `map.js` for rum, døre, inventar, veje og positioner. Registrér en ny mission i den relevante `index.js`.
- Kampagnekapitler kan genbruge en lokation via en lokal map.js, men hver mission opretter et separat kort i hukommelsen. Lokale kortændringer kan tilføjes i denne fil.
- Ny original byarkitektur: Ashport Public Market, Meridian Freight Depot og Old Quarter Municipal Archive. Hvert indsatsområde har synligt inventar og indre vægge, og kontakterne begynder inde i bygningen. Der er fortsat fabrik, havn, skov og bank.
- 2.5D-snit med delvist transparente vægge, nyt inventaratlas og naturlig dækning. Team/Scene og zoom knapper gør det muligt at fokusere på indsatsstedet uden at lede gennem hele byen.
- Døre er gangbare åbninger, ikke animerede 3D-dørmodeller. Kortene bruger stadig abstrakte felter til kollisions- og synsregler.

## Nyt i version 0.13.0: fælles scenariemotor

- Alle 12 kampagnekapitler og otte enkeltstående scenarier bruger samme faser: hændelsesrapport, lokal politireaktion, SWAT-køretøjets ankomst og briefing, før en tur kan begynde.
- Fjender starter mindst otte abstrakte kortenheder fra holdet. Dækning udledes af faktiske vægge, bygninger, træer, containere, køretøjer og inventar.
- Bank Hostages er et nyt originalt scenarie med et synligt bankinteriør, inventar, fire civile, seks-syv mistænkte og fem betjente. Spillet blokerer risikable engagementsordrer ved beskyttede gidsler. Skader på betjente, redninger og anholdelser påvirker kvalitet/score.
- Historien og rundeutløste hændelser ændrer fortsat reglerne; lokalt politis ankomst er en grafisk intro, ikke en separat politisimulation.
- `operations.js` samler generelle missionsregler; `interiors.js` indeholder originale rum og modeller, `environment-art.js` tegner dem.
- Kør `npm test` fra projektets rod for tests af simulation, AI, kort, dækning og alle spilbare scenarier.

## Nyt i version 0.12.0: detaljerede miljøer

- `environment-art.js`: materialer og miljøobjekter med originalt tekstur- og prop-atlas, projekteret i samme 2.5D-koordinatsystem som figurerne.
- By: asfalt, vejstriber, fortove, fodgængerfelter, brosten, mursten, vinduer, tage, biler og vegetation.
- Fabrik: slidt beton, afmærkede produktionsområder, murværk og maskiner. Havn: kaj, træbroer, vand og containere. Skov: jordstier, græs, træer og hytter.
- Det statiske miljø bages til én Canvas-tekstur per kort; gameplay, cover, pathfinding og synslinjer bruger stadig de eksisterende logiske kortfelter.
- Originale PNG-atlas findes i `dist/assets/environment-materials.png` og `dist/assets/environment-props.png`.

## Nyt i version 0.11.0: historiedrevet kampagne

- **Operation Glass Harbor**: 12 sammenhængende kapitler om en forsvunden efterforsker og korruption i den fiktive by Ashport. Hvert kapitel har sin egen historie, briefing, mål, modstanderprofil, radiohændelse og afslutning. Ved kapitel 12 afsluttes sagen; kampagnen kører ikke blot i ring.
- Mål skifter mellem at sikre området, redde civile, anholde en prioriteret mistænkt levende, holde en zone og beskytte hele holdet. Præcis de mål, der vises i briefingen, kontrolleres i simulationen.
- Resultater gemmes i kampagnens dossier: anholdelser, evakuerede, neutraliserede og aktive betjente. Tidligere anholdelser eller vidneudsagn ændrer faktisk modstandernes start-resolve i efterfølgende kapitel; uden nye oplysninger stiger værdien. Der er ikke flere helt separate slutninger i denne version.
- Syv standalone-scenarier har hver deres egen historie, startbriefing, separate rekorder og konklusion. Inde i mission: Menu (M) → Mission → Operation briefing. Individuelle fiktive AI-profiler reagerer på den aktuelle historie, egen tilstand og synlige kontakter. Radiohændelser ændrer også modstandernes resolve og beslutningsprofil.
- Game save version 5 bevarer tidligere gear, credits, navne, træning og niveau. Ældre gennemførte niveauer vises som færdige uden historiske resultattal; nye gennemførelser gemmes med korrekte data. Spil på ny for at opleve historien fra kapitel 1.
- Syv originale Canvas-våbenillustrationer med genkendelige fiktive silhuetter, materialer og forskellige designs; ikke fotografier af virkelige modeller. Katalogets IDs, priser og gameplay-stats er uændrede.
- Credits præsenterer spillets vision og Morten Hornsbergs koncept, design og udvikling.

## Nyt i version 0.10.0: udstyr, træning og indstillinger

- Item Store har 26 varer fordelt på våben, uniformer, beskyttelsesveste og specialudstyr. Alle kategorier har seks tiers: Common, Uncommon, Rare, Epic, Elite og Legendary. Filtrér på kategori, tier eller personligt ejede varer. Priser og spilstatistikker fremgår før køb; allerede ejede varer kan genudstyres gratis.
- Originale realistiske produktbilleder for uniformer, veste og specialudstyr; fiktive våben vises med stiliseret grafik. Gear-kataloget og tiers ligger i src/gear.js.
- Headquarters → Training center: Police 1-on-1, Sniper School, Force Entry School, SWAT School og Ethics & civilian care. Hver af de fem skoler har tre niveauer, som købes for credits. Hvert niveau giver individuelle, permanente spilbonusser; træningen foregår som opgraderinger, ikke som selvstændige missioner. Kurser og bonusser defineres i src/training.js.
- Settings findes både i hovedmenuen og pausemenuen. Styr lydstyrke, mute, fog of war, sværhedsgrad, figurernes labels, synsfelter, HP/stamina, effekter, animation, automatisk kamerafokus, zoom og turenes afspilningshastighed. Valgene gemmes i LocalStorage.
- Fog slået fra afslører kort og kontakter visuelt, men ændrer ikke fjendens syn eller betjentenes faktiske sigtelinjer. Scenarier spillet med fog slået fra registreres ikke som almindelige rekordforsøg.
- Gangcyklus har sin egen afstandstæller, så animationen ikke tæller bevægelses-XP dobbelt. Gamle kampagner migreres uden at miste eksisterende XP, navne, credits eller udstyr.

## Nyt i version 0.9.1: realistiske personer og navne

- Headquarters → Active roster → Rename eller Item Store → Rename officer: ændr navnet på én kampagnebetjent. Navnet gemmes automatisk med XP, rang og udstyr i browserens LocalStorage. Tidligere savefiler fungerer uændret; scenarier har fortsat deres egne faste hold.
- Originale sprite-atlas med realistisk 2.5D-artwork: mandlige og kvindelige betjente, mistænkte og civile, set forfra/bagfra. De er lokale PNG-filer i dist/assets.
- Gangcyklus følger den faktiske tilbagelagte afstand. Gang, sprint, vending, idle, cover, overgivelse og anholdelse har særskilte visuelle udtryk. Planlægning er stadig frosset; ingen bevægelse uden for den aktive tur.
- To sprite-atlas er originale pre-renderede billeder, ikke riggede 3D-modeller. Den ældre proceduretegnede figur fungerer som fallback.

## Nyt i version 0.9.0: terræn, hold og AI

- Seks sværhedsgrader: Rookie, Novice, Normal, Hard, Svær og Elite. De varierer bl.a. antallet af modstandere, HP, hastighed, AI-beslutninger og hukommelse.
- Kampagne og scenarier starter med fem betjente. Ingen automatisk rekruttering ved forfremmelser; eksisterende hold på over fem bevares for ikke at slette progression, XP eller udstyr.
- Seks kort i kampagnerotation: storby, forladt fabrik, havnedok, skov, gammel bydel og depot. Vand er ikke gangbart; produktionsmaskiner og træer blokerer sigt og ruter. Ujævnt terræn sænker bevægelse.
- Syv selvstændige scenarier, herunder Silent Factory, North Dock Rescue og Pine Ridge Search. Nye hændelser ændrer mål, evakueringszone eller sigt.
- Fjender har individuel regelbaseret AI med tilstande, personlighed, reaktion på synlige kontakter og tidsbegrænset hukommelse. De bruger ikke skjulte positionsdata.
- Figurerne har original, proceduralt tegnet isometrisk grafik med animation af gang, retning, idle, recoil, crouch og overgivelse. Ingen eksterne 3D-modeller er nødvendige.
- Gamle sværhedsgrader migreres automatisk (Recruit → Rookie, Tactical → Normal, Expert → Hard). Nye scenarierekorder gemmes særskilt fra tidligere versioner.

## Nyt i version 0.8.1: kompakt missionsmenu

- Kortet fylder skærmen. Kun rundestatus, Execute, Menu og en lille valgt-betjent-bjælke er synlige som standard.
- M eller Menu-knappen åbner/lukker menuen. Vælg Orders, Squad, Mission, Map eller Contacts.
- X vælger Move/auto (tidligere M). Escape lukker en åben menu; ellers vises pausemenuen.
- Ved scenariehændelser vises en lille besked; tryk for at se konsekvensen.
- På touch kan man åbne Orders eller Squad direkte fra den kompakte betjent-bjælke.

## Nyt i version 0.8.0: turbaseret strategi
Spilleren planlægger uden tidspres, vælger Execute Turn (eller T), hvorefter
betjente handler i 4 spillesekunder, fjenderne i 2,5 og næste runde starter.
Scenariehændelser fra runde 3 ændrer de faktiske missionsvilkår, bl.a. ny
evakueringszone, ekstra civil, blackout eller flyttet kontrolzone. Sidstnævnte
kræver tre hele fjendeture med ubestridt kontrol. Kampagne-save bevares;
scenarierekorder for den nye mekanik gemmes separat fra realtidsrekorder.

**[CODE_GUIDE.md](CODE_GUIDE.md)** indeholder en dansk kodegennemgang med
klasser, metoder, datafelter, interfaces/datakontrakter og præcis placering
af friendly, enemy, udstyr, XP, ranks, fog, cover, civile og UI.

Afsnit med tidligere versionsnumre beskriver udviklingshistorikken. Hvor de
omtaler realtid, tre sværhedsgrader, tidligere holdstørrelser, automatisk rekruttering, endeløs kortrotation eller kontrol i sekunder, gælder de nye regler ovenfor.

## Kør lokalt i VS Code

Åbn mappen i VS Code. Brug Live Server med `dist/index.html`, eller start en lokal HTTP-server:

```bash
python -m http.server 8080 --directory dist
```

Åbn http://localhost:8080. Åbn ikke HTML-filen direkte via file://, fordi ES-moduler kræver en HTTP-server.

Upload indholdet af dist/ til en statisk webserver for at spille online. Ingen backend, CDN eller npm-installation er nødvendig. Phaser 3.90.0 er inkluderet som en lokal fil.

## Spiltilstande (version 0.4.0)

**Campaign Mode**: Fortsæt eller start din egen kampagne, hvor levels, XP, betjente, forfremmelser, credits og individuelt udstyr gemmes.

**Scenario Mode**: Spil selvstændige, originale operationer med faste hold og startudstyr, særskilte mål og sværhedsgrad. Scenarier bruger deres egne midlertidige betjente; de kan ikke ændre kampagnens hold, XP, credits eller udstyr. Scenarierekorder gemmes lokalt i et separat LocalStorage-nøglefelt. Hvert scenarie har sin egen rekord pr. sværhedsgrad.

| Scenarie | Startende hold | Mål |
|---|---:|---|
| Harbor Rescue | 5 | Evakuer tre civile; det er ikke nødvendigt at sikre alle mistænkte. |
| Depot Warrant | 5 | Anhold prioriteret mistænkt S1 levende, løs de øvrige mistænkte og evakuer en civil. |
| Quarter Lockdown | 5 | Sikr alle mistænkte og evakuer to civile uden at miste nogen betjent. |
| Square Control | 5 | Hold den markerede zone ukontesteret i tre hele fjendeture. |
| Silent Factory | 5 | Sikr alle mistænkte og evakuer civile. |
| North Dock Rescue | 5 | Evakuer civile fra havnedokken. |
| Pine Ridge Search | 5 | Løs mistænkte og evakuer den civile. |

De syv scenarier har forskellige kort, mål, hændelser og udstyr. Man kan vælge en af de seks sværhedsgrader uafhængigt af kampagnens valg. Scenarierne registrerer gennemførte forsøg, sejre, bedste tid og bedste score. Scenarier giver ikke kampagne-XP, credits eller forfremmelser.

## Spil

1. Campaign Mode → New campaign eller Continue campaign → Headquarters. Vælg en af de seks sværhedsgrader.
2. Deploy Unit. Klik/tap på en betjent eller vælg vedkommende i holdoversigten.
3. Klik på en gade for at gå derhen. Klik på en rød mistænkt for at engagere vedkommende. Betjenten bevæger sig efter behov og skyder automatisk, så længe ordren er aktiv. Fjenderne patruljerer, bevæger sig og kan svare igen. Deres tilstand ændres løbende.
4. Vælg Arrest, hvis du vil forsøge at få en mistænkt til at overgive sig uden at skyde. Overgivne mistænkte skal anholdes. Når en mistænkt i en Engage-ordre overgiver sig, skifter ordren automatisk til anholdelse.
5. Klik på en gul civil for at frigive personen, som derpå bevæger sig til den turkise EVAC-zone.
6. Brug den valgte betjents specialevne. Hver evne har en cooldown på 15 sekunder.
7. All units styrer alle aktive betjente. Gruppebevægelse fordeler dem til forskellige felter. Vælg en enkelt betjent igen for individuel styring. Ved en redningsordre til hele gruppen går nærmeste aktive betjent.
8. Gennemført mission kræver alle civile i sikkerhed, alle mistænkte anholdt eller neutraliseret, samt mindst én aktiv betjent. Spilleren får en forfremmelse, XP og credits til det eksisterende hold. Hvis alle betjente er sat ud af spillet, kan missionen prøves igen uden tab af tidligere progression.
9. Continue indlæser kampagnen fra browserens LocalStorage. Ny kampagne kræver bekræftelse, hvis et save findes.

**Tastatur:** 1–9 vælges betjent, G hele holdet, A Engage, Q Arrest, M Menu, X Move/auto, H Hold, mellemrum specialevne, Escape Pause. Alt kan også udføres med mus eller touch. Kontaktoverblikket kan bruges til at vælge kontakter inden for holdets aktuelle synsfelt, også når figurerne er svære at klikke på.

## Rangsystem, escort og ny forside (version 0.7.0)

- Kampagne og hver enkelt betjent følger den originale rangstige: Rookie → Patrol → Officer → Trainee → Sergeant → Master Chief → Lieutenant → Captain → Major → Commander → Deputy Chief → Chief → Commissioner. Stavning og rækkefølge er valgt til spillet og er ikke en virkelig politirangordning.
- Hver succesfuld kampagnemission giver én rang til betjentene, separat fra XP og specialer. Efter maksimal rang fortsætter levels, erfaring og credits uden automatisk rekruttering. Ældre kampagner får beregnet tidligere tjenestetid uden tab af udstyr, XP eller valuta.
- Rang vises i HQ, Item Store, dossier, holdkort og missionsevaluering. Rangstigen kan åbnes i HQ. Scenarier påvirker ikke kampagnens rang.
- Efter frigivelse fører den tildelte betjent den civile til EVAC. Den civile følger betjenten i tæt afstand og får aldrig sit eget selvstændige rutevalg til EVAC. Escort sænker og stopper betjenten efter behov, og sprint er slået fra under escort. Hold stopper betjenten, og den civile venter tæt på. Klik på den civile igen for at genoptage escort eller udpege en anden betjent.
- Ved tab af escort venter den civile på stedet. En ny tildelt betjent skal fysisk møde den civile, før overdragelsen sker. Begge skal være ved EVAC, før redningen registreres, og den aktive eskortebetjent får XP og karrierestatistik.
- Introen bruger det oprindeligt godkendte billede af biljagten. Hovedmenuen har sit eget originale billede af fem SWAT-betjente, tre mænd og to kvinder, stående som et team i fuldt udstyr. Begge WebP-filer ligger lokalt i dist/assets og kræver ikke ekstern billedtjeneste.

## Kontakter og fjendestatus (version 0.6.1)

- Mission Status tæller Hostile, Surrendered, Arrested og Neutralized særskilt.
- Contacts viser status for alle briefingens kontakter. Ikke fundne kontakter er markeret Not located uden position; tidligere synlige aktive kontakter har Last seen-status og kan ikke angribes uden for synsfeltet.
- Anholdelse og neutralisering registreres ved handlingen, uafhængigt af næste fog-opdatering. Bekræftede afsluttede kontakter bevarer status og markør på kort og minimap, også når holdet forlader området. Grøn markør angiver anholdt og grå markør angiver neutraliseret.
- Neutralized betegner en spilfigur, der er sat ud af spillet; motoren skelner endnu ikke mellem døde og andre former for neutralisering.

## Udvidet by og fog of war (version 0.6.0)

- De tre originale byer har nu 41 × 41 felter i stedet for 13 × 13. Det er 1.681 mod 169 felter, svarende til ca. 9,95 gange større areal. Hver by indeholder ni sammenhængende distrikter og mindst 37 bygninger. Missionerne fordeler kontakter ud over byen; Square Control har fået en zone i det centrale nye distrikt.
- Fog of war er aktiv i alle missioner og nulstilles ved start. Uudforskede områder er mørke. Tidligere udforskede områder bliver dæmpede, når holdet forlader dem. Synsfeltet følger de aktive betjente og blokeres af bygninger.
- Fjender og ikke-evakuerede civile vises kun ved aktuelt syn; tidligere fundne kontakter er markeret som sidst set og kan ikke vælges, før der igen er synskontakt. En aktiv kontaktordre bruger sidste kendte position, hvis kontakten forsvinder. Egne betjente og civile under evakuering kan fortsat ses.
- City Map viser udforskningsprocent, egne betjente, synlige kontakter og kameraets område. Briefingen angiver brede søgesektorer, ikke skjulte fjenders præcise placering. Tap eller klik på oversigtskortet for at flytte kameraet.
- Træk i selve byen med mus eller finger for at bevæge kameraet. Piletaster kan også flytte kameraet; musehjul, knapperne +/− eller tastaturets +/− zoomer, og Focus eller R centrerer den valgte betjent. På mindre skærme åbnes oversigtskortet med Map-knappen.
- Kampagnegemning og alle tidligere udstyrs- og erfaringssystemer er uændrede. Fog gemmes kun for den aktive mission; der er ikke mission-save midt i et level.

## Eye sight, cover og udstyr (version 0.3.0)

- **Eye sight:** Fjender bruger et drejeligt, afgrænset synsfelt, rækkevidde og fri sigtelinje. Bygningers geometri blokerer sigtelinjen. Fjenden mister aktiv sporing, når betjenten kommer uden for synsfeltet. Helt tæt på findes en lille spilbaseret opdagelseszone uafhængigt af retningen.
- **Sight:** Slå synsfelter til eller fra. Rød grafik viser fjenders registreringsområde for den valgte betjent; blå grafik viser betjentens eget synsområde. Kun synlige fjender og deres synsfelter vises i missionen; tidligere kendte kontakter vises med sidste kendte status.
- **Cover:** Klik på de blå skjoldmarkerede felter eller knappen Cover. Betjenten bevæger sig til cover og går i skjul. Ved holdvalg fordeles aktive betjente til forskellige coverfelter. Lavt cover har geometrisk afskærmning fra én side, reduceret registreringsafstand og mindre skade, mens betjenten er i cover. Bevægelse forlader cover.
- **Item store:** Headquarters → Item store eller Change loadout. Vælg den enkelte betjent og køb eller udstyr genstande. Hver betjent ejer sit eget udstyr i slots for uniform, beskyttelsesvest og tilbehør. Udstyr, valuta og XP gemmes lokalt.
- Man starter med 500 CR. Gennemførte missioner giver CR, ekstra belønning for anholdelser og evakuering samt den sædvanlige forfremmelse. Tidligere gemte kampagner får en valuta-beholdning baseret på deres level og bevarer XP og holdstørrelse.
- Camouflage reducerer opdagelse og ændrer uniformens farver. Veste modificerer spilskade/bevægelse, optik udvider spillerens synsområde, medicintaske kan anvendes én gang pr. mission, og stun module påvirker modstanderens resolve.
- Tastatur: C = cover, V = synsfelter, K = medicintaske. Samme funktioner findes i touch-brugerfladen.

## Våben, stamina og individuel erfaring (version 0.5.0)

**Fiktive spilvåben:** Der er tilføjet et weapon-slot til hvert individuelt loadout. Seks våbenklasser har forskellige fiktive game stats for HP-skade pr. hit, angreb pr. sekund, træfsandsynlighed, rækkevidde i spilfelter, bevægelseshastighed og resolve. Der anvendes ingen virkelige våbenspecifikationer. Standardvåben følger enhver betjent; øvrige våben købes i Item Store. De er personligt ejet og kan skiftes gratis bagefter.

| Våben | Credits | HP/hit | Angreb/sek | Accuracy |
|---|---:|---:|---:|---:|
| Patrol Sidearm | 0 | 22 | 1.32 | 88% |
| Swift Compact | 280 | 16 | 2.05 | 80% |
| Vector Carbine | 440 | 29 | 1.48 | 89% |
| Sentinel Precision | 690 | 38 | 0.91 | 96% |
| Pacifier Pulse | 360 | 7 | 1.51 | 91% |
| Aegis Elite | 980 | 31 | 1.68 | 94% |

Værdierne er alene designet til denne fiktive spilsimulation. Armor påvirker betjentens maksimale HP og beskyttelse. Våben har ulemper og fordele, så flere credits giver nye muligheder snarere end ubetingede gevinster.

**Stamina:** Bevægelse og angreb bruger stamina. Sprint (F eller Sprint-knappen) øger bevægelsesfarten mod større forbrug. Ved lav stamina bevæger betjenten sig langsommere, og den effektive accuracy falder. Hold eller ophold i cover genopretter stamina. Stamina og HP vises i holdoversigten.

**Erfaring:** Hver betjent har seks separate erfaringsområder med levels fra 1 til 10. Niveauet stiger for hver 100 action-XP i et område. Effekterne er afgrænset af maksimumlevel.

- Combat: XP fra træffere, neutralisering og overgivelse efter kamp. Øger skade og præcision.
- Negotiation: XP fra vellykket konfliktløsning, overgivelse, gidselfrigivelse og anholdelser. Øger forhandlingsevnen.
- Civilian protection: XP når en betjents ansvarlige civile kommer sikkert til EVAC. Øger escort-hastighed.
- Fitness: XP fra bevægelse i missionen; øger stamina og restitution.
- Team support: XP fra reel heling, afværget skade og støtteevner; forbedrer heling.
- Recon: XP for opdagelse af forskellige modstandere; udvider synsfeltet.

**Negotiate (N)**: Vælg denne ordre og en mistænkt for at reducere resolve uden HP-skade. En mistænkt som overgiver sig skal stadig anholdes. Visse civile har nu en vagt, som skal overgive sig eller neutraliseres før frigivelse; en rescue-ordre forhandler automatisk først. Frigivne civile følger den ansvarlige betjent og standser, når betjenten holder position eller bliver sat ud af spillet. Civile modtager ikke skade i denne prototype.

**Dossier:** Headquarters → Experience (eller View experience i Item Store) viser hver betjents separate levels, XP og karrierestatistik, bl.a. neutraliseringer, anholdelser, gidseludgivelser og civile reddet. Kampagnens action-XP vises live men gemmes først ved en gennemført mission, sammen med 100 generelle XP og en ny betjent. Scenarier har fortsat deres egne midlertidige betjente og påvirker ikke kampagnens erfaring. Versionsopgraderingen migrerer tidligere kampagnegemninger, beholder XP, credits og loadout, og tilføjer det nye standardvåben.

## Arkitektur

- dist/index.html: indlæser grafikmotoren og JavaScript-moduler.
- dist/style.css: responsiv menu og HUD.
- dist/src/main.js: GameController binder HTML-knapper til scener og kampagnen.
- dist/src/model.js: Officer, Campaign, SaveManager, skills, missioner og sværhedsgrader. Uafhængig af grafikmotor.
- dist/src/scenarios.js: SCENARIOS, faste scenariehold, uafhængige rekorder, tid og score. Tilføj nye originale scenarier her.
- dist/src/combat.js: MissionSimulation, uafhængig af Phaser. Indeholder spillets løbende AI, bevægelsesordrer, helbred, specialevner, anholdelse, evakuering og sejr/nederlag.
- dist/src/scenes.js: IntroScene og MissionScene nedarver fra Phaser.Scene og afbilder simulationen med grafik, animationer, input og lyd.
- dist/src/world.js: isometrisk projektion, tre originale bykort og BFS-stifinding.
- dist/src/audio.js: simple originalt syntetiserede UI- og kamplyde via Web Audio API.
- dist/vendor/: lokalt Phaser-bibliotek og MIT-licens.
- tests/: tests af kampagne, gemning, AI, kamp, pathfinding, missioner, sigtelinjer, cover, individuelle køb, våbenstatistikker, stamina, gidsler, escort, erfaringsudvikling og alle syv selvstændige scenarier.

OOP: en Officer repræsenterer én betjent. Campaign ejer en liste af Officers. promote() er eneste sted, hvor kampagnen stiger i level og får én ny betjent. Scene-klasserne nedarver fra Phaser.Scene og implementerer selv create() og update(). MissionSimulation adskiller spilregler fra grafik og kan derfor testes i Node.js.

Isometrisk koordinat:
screenX = originX + (x-y)*tileWidth
screenY = originY + (x+y)*tileWidth*0.48
BFS beregner en rute mellem gangbare felter, så karaktererne går uden om bygninger.

## Tests

`npm test` (Node.js 18+). Ingen pakker skal installeres. Tests inkluderer gennemspilning af kampagnekort og alle syv scenarier på Normal-sværhedsgrad samt nye terræn-, AI- og animationstests.

## Credits

**Morten Hornsberg — Concept, design & development**

## Begrænsninger

Version 0.7.0 bruger originalt forsidebillede og procedurelt tegnede byobjekter og karakterer. Ingen Kenney-ressourcer er inkluderet. Der er endnu ikke detaljerede indendørs miljøer, komplekse animationer, multiplayer eller servergemning. Tre forskellige kampagnekort genbruges efter level 3 med stigende antal fjender (maks. 14), civile og flere betjente. Fjender kan ikke angribe civile i denne prototype. Der er ingen permanent tab af betjente eller længerevarende skader. Sværhedsgrader justerer modstandernes gameplayværdier. Browsergemning er lokal på enheden og synkroniseres ikke automatisk.

Scenario Mode er begyndelsen på et større bibliotek af originale scenarier; der er endnu ikke en scenarie-editor, detaljerede indendørs bygninger.

### 0.17.0 — Fælles bygningskatalog
Bykortene benytter nu samme byggemodeller fra Kenney City Kit (Commercial), tilpasset spillets isometriske projektion og fælles afdæmpede palet. Scenarier beholder deres geometri, interiører og regler; specialbygninger som lagerhaller og hytter beholder deres egen grafik. Kenney (CC0) er også krediteret for udvalgte partikler fra Smoke Particles. Se `CODE_GUIDE.md` for model-ID'er og import.

## Licens og GitHub

Spillet er source-available. Se `LICENSE` for vilkårene for spillets originale kode og grafik. Tredjepartslicenserne for Phaser og Kenney bevares uændret.

Projektets spilbare kildefiler og alle grafikressourcer ligger i `dist/`. Denne mappe skal med i Git. Start fra projektets rod med `python -m http.server 8080 --directory dist`, og åbn `http://localhost:8080` i browseren. Kør `npm test` med Node.js 18 eller nyere for at teste projektet.
