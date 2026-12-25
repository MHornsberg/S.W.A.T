import {CareerProfile,careerKey,LEVEL_THRESHOLDS,CAREER_POINTS} from './career.js';
/** HTML-BRUGERGRÆNSEFLADEN: menuer, HQ, Item Store, HUD og knapper. Modelændringer sker gennem klasser. */
import {Campaign,SaveManager,missionFor,DIFFICULTIES,ITEMS,SLOTS,TIERS,filterGear,missionReward,SKILLS,EXPERIENCE_TRACKS,experienceTotal,trackLevel,RANKS,rankForLevel} from './model.js';
import {TRAINING_COURSES,trainingPrice} from './training.js';
import {DEFAULT_SETTINGS} from './settings.js';
import {AudioFeedback} from './audio.js';
import {IntroScene,MissionScene} from './scenes.js';
import {SCENARIOS,scenarioFor,createScenarioTeam,ScenarioRecords,scenarioScore,formatTime} from './scenarios.js';
import {layoutForMission,SIZE,isWalkable} from './world.js';
import {roomAt,roomStatus} from './doors.js';
import {surfaceAt} from './terrains.js';
import {characterRow} from './sprite-actors.js';
import {AI_LABELS} from './enemy-ai.js';
import {contactStatus} from './fog.js';
import {missionEventFor} from './mission-events.js';
import {TURN_RULES} from './turns.js';
import {CAMPAIGN_TITLE,CAMPAIGN_PREMISE,CHAPTERS,storyContext} from './story.js';
import {weaponArt} from './weapon-art.js';
const $=s=>document.querySelector(s);
// Brugerindtastede navne vises altid som tekst, aldrig som HTML.
const htmlText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mark='<span class="mark" aria-hidden="true">TC</span>';
const top=(right='')=>'<header class="topbar"><div class="brand">'+mark+'TACTICAL COMMAND</div><div class="top-actions">'+right+'</div></header>';
const bottom='<footer class="bottomline"><span>Morten Hornsberg</span><span>BUILD 0.22.1</span></footer>';
/** Hovedklasse, der forbinder DOM, Phaser, kampagnesave og missioner. */
class GameController {
  /** Indlæs settings/save, opret Phaser og vis intro. */
  constructor(){this.root=$('#interface');this.settings=SaveManager.settings();this.audio=new AudioFeedback(()=>this.settings);this.campaign=SaveManager.load();this.career=CareerProfile.load();this.interruptedResult=this.career.interrupt();this.careerSaved=this.career.save();this.campaign?.setCareerLevel(this.career.careerLevel);this.scenarioRecords=ScenarioRecords.load();this.activeScene=null;this.screen='intro';this.game=new Phaser.Game({type:Phaser.AUTO,parent:'game-container',backgroundColor:'#101f25',scale:{mode:Phaser.Scale.RESIZE,width:window.innerWidth,height:window.innerHeight},render:{antialias:true,pixelArt:false},scene:[IntroScene,MissionScene],callbacks:{preBoot:g=>g.controller=this}});this.intro()}
  /** Knyt en HTML-knap til en klikfunktion og lyd. */
  bind(id,handler){const el=$('#'+id);if(el)el.addEventListener('click',()=>{this.audio.play();handler()})}
  /** Vis introduktionsskærmen. */
  intro(){this.root.innerHTML='<div class="intro"><div class="intro-logo">'+mark+'<h1>SWAT</h1><p>TACTICAL COMMAND</p><div class="load"></div></div><button id="skip" class="ghost skip">Skip intro</button></div>';this.bind('skip',()=>this.menu());this.introTimer=setTimeout(()=>this.menu(),2450)}
  /** Vis hovedmenuen. */
  menu(){clearTimeout(this.introTimer);if(this.activeScene){this.game.scene.stop('Mission');this.game.scene.start('Intro')}this.screen='menu';this.campaign=SaveManager.load()??this.campaign;this.campaign?.setCareerLevel(this.career.careerLevel);this.root.innerHTML=top('<button id="fullscreen" class="ghost fullscreen">Fullscreen</button>')+'<section class="menu-screen"><div class="menu-content"><p class="eyebrow">Tactical Strategy</p><h1 class="menu-title">SWAT</h1><p class="subtitle">TACTICAL COMMAND</p><p class="description">Build your unit. Plan each turn. React to changing mission objectives and lead your officers to command.</p>'+this.careerPanel()+(this.interruptedResult?'<p class="career-warning">Previous active mission was interrupted. Level Score: '+this.career.levelScore+'</p>':'')+'<div class="menu-buttons"><button id="campaign-mode">Campaign mode <small>'+(this.campaign?(this.campaign.completed?'Completed':'Chapter '+this.campaign.level):'Operation Glass Harbor')+'</small></button><button id="scenario-mode">Scenario mode <small>Standalone operations</small></button><button id="settings">Settings</button><button id="credits">Credits</button><button id="reset-progress" class="reset-progress">Start over <small>Reset all progress</small></button></div></div></section>'+bottom;
    this.bind('fullscreen',()=>this.fullscreen());this.bind('campaign-mode',()=>this.campaignMenu());this.bind('scenario-mode',()=>this.scenarioMenu());this.bind('settings',()=>this.showSettings());this.bind('reset-progress',()=>this.confirmResetProgress());this.bind('credits',()=>this.modal('<h2>About the game</h2><div class="creator-credit"><span class="kicker">Concept, design &amp; development</span><h3>Morten Hornsberg</h3></div><h3>Strategy with a purpose</h3><p>SWAT — Tactical Command was created around the idea that a police strategy game should reward judgement, teamwork and responsibility, not simply the number of opponents defeated. Build a specialist unit, develop its officers, protect civilians and make decisions that shape the course of an investigation.</p><p>Every operation puts the player in a different situation. The turn-based format gives you time to think; evolving objectives and character behaviour demand that you adapt. The campaign follows an original story, while independent scenarios explore different challenges.</p><h3>Technology &amp; artwork</h3><p>An independent browser game developed with JavaScript and Phaser 3.90.0 (MIT), featuring original illustrations, characters and procedural environments. City buildings and selected visual particles use Kenney City Kit (Commercial) and Smoke Particles (CC0), adapted to a shared visual palette. All characters, events and gameplay statistics are fictional.</p><a class="ghost" href="./tactical-command-source.zip" download>Download JavaScript source (ZIP)</a><button id="close-modal" class="primary">Back</button>'))}
  /** Vis fortsæt/nyt spil og kampagnefremskridt. */
  campaignMenu(){
    this.screen='campaign-menu';const c=this.campaign;
    this.root.innerHTML=top('<button id="back-main" class="ghost">Main menu</button>')+
      '<section class="mode-screen"><div class="panel campaign-overview"><div class="kicker">Campaign mode</div><h2>'+CAMPAIGN_TITLE+'</h2><p class="muted">'+CAMPAIGN_PREMISE+'</p><p>12 connected story chapters · Five specialist officers · Persistent equipment, training and consequences.</p>'+
      (c?'<div class="campaign-progress"><div class="kicker">Current campaign</div><h3>'+c.rank+'</h3><p>'+(c.completed?'Investigation closed.':'Next chapter: '+c.currentMission.name)+'</p><div class="stats campaign-stats"><div class="stat"><span class="muted">Chapter</span><b>'+c.level+'</b></div><div class="stat"><span class="muted">Squad</span><b>'+c.roster.length+'</b></div><div class="stat"><span class="muted">Credits</span><b>'+c.credits+'</b></div></div></div><button id="continue-campaign" class="primary">'+(c.completed?'View completed campaign':'Continue campaign')+'</button>':'<div class="campaign-progress"><h3>Rookie</h3><p class="muted">Chapter 1 · 5 officers · 500 CR</p></div>')+
      this.careerPanel()+'<button id="new-campaign" class="'+(c?'ghost':'primary')+'">New campaign</button></div></section>'+bottom;
    this.bind('back-main',()=>this.menu());this.bind('continue-campaign',()=>this.hq());this.bind('new-campaign',()=>{if(c)this.confirmNew();else this.newGame()})
  }
  /** Vis scenarieoversigt, sværhedsgrad og mål. */
  scenarioMenu(){
    if(this.activeScene){this.game.scene.stop('Mission');this.game.scene.start('Intro')}
    this.screen='scenario-menu';const d=DIFFICULTIES[this.settings.scenarioDifficulty]?this.settings.scenarioDifficulty:'normal';this.settings.scenarioDifficulty=d;
    const complete=SCENARIOS.filter(s=>this.scenarioRecords.get(s.id,d)?.wins>0).length;
    this.root.innerHTML=top('<button id="back-main" class="ghost">Main menu</button>')+
      '<section class="scenario-screen"><div class="scenario-header"><div><div class="kicker">Scenario mode</div><h2>Special operations</h2><p>Choose an original standalone mission. Each has a fixed squad, a distinct objective, a live mission event and a separate record. Your equipment and story progress remain unchanged; Level Score is shared.</p>'+this.careerPanel()+'</div><div class="scenario-filter"><label for="scenario-difficulty">Difficulty</label><select class="difficulty-select" id="scenario-difficulty">'+Object.entries(DIFFICULTIES).map(([k,v])=>'<option value="'+k+'" '+(k===d?'selected':'')+'>'+v.label+'</option>').join('')+'</select><small>'+complete+' / '+SCENARIOS.length+' completed on '+DIFFICULTIES[d].label+'</small></div></div>'+
      '<div class="scenario-grid">'+SCENARIOS.map(s=>{const m=scenarioFor(s.id,d),record=this.scenarioRecords.get(s.id,d),team=createScenarioTeam(s);return '<article class="panel scenario-card"><div class="briefing-map"><canvas data-briefing-map="'+s.id+'" width="480" height="180" aria-label="Map overview of '+s.district+'"></canvas><div class="map-caption">'+s.district+' · '+layoutForMission(s).size+' × '+layoutForMission(s).size+'</div></div><div class="scenario-card-body"><div class="scenario-card-heading"><h3>'+s.name+'</h3>'+(record?.wins?'<span class="record-badge">Completed</span>':'')+'</div><p class="muted">'+m.story+'</p><p class="story-lead">'+m.lead+'</p><div class="scenario-counts"><div><b>'+team.roster.length+'</b><span>Officers</span></div><div><b>'+m.enemyCount+'</b><span>Suspects</span></div><div><b>'+s.civilians+'</b><span>Civilians</span></div></div><ul class="scenario-objectives">'+[...s.instructions,missionEventFor(s).hint].map(t=>'<li>'+t+'</li>').join('')+'</ul><div class="scenario-team"><strong>Assigned squad</strong><span>'+team.roster.map(o=>o.specialization.name).join(' · ')+'</span></div><div class="scenario-record"><span>'+(record?.wins?'Best time: '+formatTime(record.bestTime)+' · Score: '+record.bestScore:record?.attempts?record.attempts+' finished attempts':'Not yet attempted')+'</span></div><button class="primary" data-scenario="'+s.id+'">Read briefing</button></div></article>'}).join('')+'</div></section>'+bottom;
    this.bind('back-main',()=>this.menu());$('#scenario-difficulty').addEventListener('change',e=>{this.settings.scenarioDifficulty=e.target.value;SaveManager.saveSettings(this.settings);this.scenarioMenu()});
    document.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{this.audio.play();this.openScenarioBriefing(b.dataset.scenario,d)});
    document.querySelectorAll('[data-briefing-map]').forEach(canvas=>this.drawBriefingMap(canvas,SCENARIOS.find(s=>s.id===canvas.dataset.briefingMap)))
  }
  /** Tegn scenariets briefingkort på canvas. */
  drawBriefingMap(canvas,scenario){
    const c=canvas.getContext('2d');if(!c||!scenario)return;
    const map=layoutForMission(scenario),w=canvas.width,h=canvas.height,t=Math.min(w/(map.size*2+4),h/(map.size*.52+5)),origin={x:w/2,y:24};
    const p=(x,y,z=0)=>({x:origin.x+(x-y)*t,y:origin.y+(x+y)*t*.26-z*t*.42});
    const poly=(points,fill,stroke=null)=>{c.beginPath();points.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}};
    const quad=(x,y,a,b,z=0)=>[p(x,y,z),p(x+a,y,z),p(x+a,y+b,z),p(x,y+b,z)];
    c.fillStyle='#13242b';c.fillRect(0,0,w,h);
    for(let x=0;x<map.size;x++)for(let y=0;y<map.size;y++){poly(quad(x,y,1,1),({water:'#315e78',pier:'#93846b',quay:'#768a8b',factory:'#72716a',gravel:'#55584c',grass:'#405b43',mud:'#625a48',trail:'#9b896c'})[surfaceAt(map,x,y)]||((x+y)%2?'#253a40':'#2a4147'),'#3a5054')}
    for(const b of [...map.buildings].sort((a,b)=>a.x+a.y-b.x-b.y)){
      const flat=quad(b.x,b.y,b.w,b.d),roof=quad(b.x,b.y,b.w,b.d,b.h);
      poly([flat[1],flat[2],roof[2],roof[1]],'#32474b','#26363c');poly([flat[2],flat[3],roof[3],roof[2]],'#263a42','#24383f');poly(roof,'#6b8286','#93a5a2')
    }
    const objective=scenario.control||map.extract;poly(quad(objective.x,objective.y,1,1),scenario.control?'#e6c576':'#9ae6bd','#ebf1d2');
    const spawn=p(map.spawn.x+.5,map.spawn.y+.5);c.fillStyle='#98c9e6';c.beginPath();c.arc(spawn.x,spawn.y,5,0,Math.PI*2);c.fill();
    c.font='bold 11px Segoe UI, sans-serif';c.fillStyle='#e7e8d0';const target=p(objective.x+.5,objective.y+.5);c.fillText(scenario.control?'HOLD':'EVAC',target.x+8,target.y+4)
  }
  /** Scenariobriefing: historien og de faktiske mål vises inden indsatsen starter. */
  briefingContent(m){
    return '<p class="story-narrative">'+htmlText(m.story)+'</p><div class="story-intel"><h3>Command briefing</h3><p>'+htmlText(m.lead)+'</p><h3>Opposition report</h3><p>'+htmlText(m.opposition)+'</p>'+(m.context?'<h3>Previous operation</h3><p>'+htmlText(m.context.text)+'</p>':'')+'<h3>Mission objectives</h3><ul>'+m.instructions.map(x=>'<li>'+htmlText(x)+'</li>').join('')+'</ul><p class="mission-brief-event"><b>Dispatch update:</b> '+htmlText(missionEventFor(m).hint)+'</p></div>';
  }
  openScenarioBriefing(id,difficulty){
    const m=scenarioFor(id,difficulty);if(!m)return;
    this.modal('<div class="kicker">Standalone operation · '+m.district+'</div><h2>'+m.name+'</h2>'+this.briefingContent(m)+'<button class="primary" id="start-scenario">Deploy unit</button><button class="ghost" id="close-modal">Back</button>');
    this.bind('start-scenario',()=>this.deployScenario(id,difficulty));
  }
  /** Vis kampagnen som en lukket række scenarier med faktisk historik. */
  storyJournal(){
    const c=this.campaign;
    this.modal('<div class="kicker">Campaign dossier</div><h2>'+CAMPAIGN_TITLE+'</h2><p>'+CAMPAIGN_PREMISE+'</p><div class="chapter-list">'+CHAPTERS.map((m,i)=>{
      const entry=c.storyHistory.find(x=>x.chapter===i+1),done=i+1<c.level,current=i+1===c.level;
      return '<article class="chapter-row '+(current?'chapter-current':'')+'"><div class="chapter-state">'+(done?'Completed':current?'Current':'Locked')+'</div><h3>Chapter '+(i+1)+' · '+(done||current?m.name:'Classified')+'</h3>'+(done?'<p>'+m.outcome+'</p>'+(entry?'<small>'+entry.arrested+' arrests · '+entry.safe+' evacuated · '+entry.neutralized+' neutralized</small>':'<small>Completed before story records were introduced.</small>'):current?'<p>'+m.lead+'</p>':'')+'</article>';
    }).join('')+'</div><button class="primary" id="close-modal">Back</button>');
  }
  /** Start et selvstændigt scenarie med et separat hold. */
  deployScenario(id,difficulty,confirmed=false){
    const scenario=scenarioFor(id,difficulty);if(!scenario)return;
    const key=careerKey('scenario',id,scenario.difficultyKey);
    this.launchCareer(key,confirmed,attempt=>{
      const team=createScenarioTeam(scenario);
      team.roster.forEach(o=>o.careerLevel=this.career.careerLevel);
      this.openMission({campaign:team,difficulty:scenario.difficultyKey,scenarioId:id,attemptId:attempt.id});
    },()=>this.deployScenario(id,difficulty,true));
  }
  careerPanel(){
    const c=this.career,next=c.nextThreshold;
    return '<div class="career-panel"><strong>Career Level '+c.careerLevel+' · '+rankForLevel(c.careerLevel)+'</strong><span>Level Score: '+c.levelScore+(next===null?' · Further ranks pending':' / '+next)+'</span>'+(next===null?'':'<progress max="'+next+'" value="'+Math.max(0,c.levelScore)+'"></progress>')+(this.careerSaved?'':'<small class="career-warning">Browser storage unavailable. Score is session-only.</small>')+'</div>';
  }
  launchCareer(key,confirmed,start,confirm){
    if(this.career.active)return;
    if(this.career.pending(key)&&!confirmed){
      this.modal('<div class="kicker">RETRY MISSION</div><h2>Restart this operation?</h2><p>The previous defeat remains recorded. Your current Level Score is '+this.career.levelScore+'. Restarting deducts '+Math.abs(CAREER_POINTS.retry)+' points, leaving '+(this.career.levelScore+CAREER_POINTS.retry)+'.</p><button class="primary" id="confirm-retry">Retry (−25)</button><button class="ghost" id="close-modal">Cancel</button>');
      this.bind('confirm-retry',confirm);return;
    }
    const attempt=this.career.begin(key,confirmed);if(!attempt)return;
    this.careerSaved=this.career.save();this.interruptedResult=null;start(attempt);
  }
  openMission(data){
    this.audio.stopSpeech();
    this.screen='mission';
    this.root.innerHTML='';
    this.game.scene.stop('Intro');
    if(this.activeScene)this.game.scene.stop('Mission');

    // Start den lokale optagelse i Deploy-klik, før Phaser indlæser missionen.
    const mission=scenarioFor(data.scenarioId,data.difficulty)||
      missionFor(data.campaign.level,data.difficulty,data.campaign.storyHistory);
    if(mission.hostageScene){
      this.audio.playDispatch();
      data={...data,dispatchStarted:true};
    }
    this.game.scene.start('Mission',data);
  }
  startCareerAttempt(scene){
    this.career.start(scene.attemptId);this.careerSaved=this.career.save();
    scene.sim.onConsequence=entry=>{if(this.career.record(scene.attemptId,entry))this.careerSaved=this.career.save()};
  }
  settleCareer(scene){
    for(const entry of scene.sim.consequences)this.career.record(scene.attemptId,entry);
    const result=this.career.finish(scene.attemptId,scene.sim.result,{quality:scene.sim.quality.quality,assisted:scene.sim.assisted,reason:scene.sim.failureReason||''});
    this.careerSaved=this.career.save();this.campaign?.setCareerLevel(this.career.careerLevel);return result;
  }
  careerReport(result){
    if(!result)return '';
    const signed=n=>n>0?'+'+n:String(n);
    return '<section class="career-report"><h3>Career results</h3><div><span>Previous Level Score</span><b>'+result.before+'</b></div>'+result.entries.map(entry=>'<div><span>'+htmlText(entry.reason)+'</span><b class="'+(entry.amount<0?'negative':'positive')+'">'+signed(entry.amount)+'</b></div>').join('')+'<div class="career-total"><span>Level Score</span><b>'+result.score+'</b></div>'+(result.outcome==='failure'?'<div><span>Retry penalty</span><b class="negative">−25</b></div><div><span>Score after retry</span><b>'+(result.score+CAREER_POINTS.retry)+'</b></div>':result.careerLevel>result.previousLevel?'<p class="positive">Promoted to '+rankForLevel(result.careerLevel)+'</p>':'<p>Rank retained · '+rankForLevel(result.careerLevel)+'</p>')+(this.careerSaved?'':'<p class="career-warning">Browser storage unavailable. Point changes are session-only.</p>')+'</section>';
  }
  /** Skift browserens fuldskærmstilstand. */
  fullscreen(){try{if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{});else document.documentElement.requestFullscreen?.()?.catch(()=>{})}catch{}}
  /** Opret et dialogvindue med HTML-indhold. */
  modal(html){this.closeModal();const div=document.createElement('div');div.className='modal-wrap';div.id='modal';div.innerHTML='<section class="panel modal" role="dialog" aria-modal="true">'+html+'</section>';this.root.append(div);this.bind('close-modal',()=>this.closeModal());div.querySelector('button')?.focus({preventScroll:true})}
  /** Fjern det aktive dialogvindue. */
  closeModal(){$('#modal')?.remove()}
  /** Nulstil kun spillets egne gemte fremskridt. Behold brugerindstillinger. */
  confirmResetProgress(){
    this.modal('<h2>Start completely over?</h2>'+
      '<p>This permanently resets your campaign, squad, credits, career rank, Level Score, mission attempts and scenario records. Your settings are kept.</p>'+
      '<button class="primary" id="confirm-reset-progress">Reset all game progress</button>'+
      '<button class="ghost" id="close-modal">Cancel</button>');
    this.bind('confirm-reset-progress',()=>this.resetGameProgress());
  }

  resetGameProgress(){
    // Denne funktion bruges kun fra hovedmenuen efter bekræftelse.
    if(this.screen!=='menu')return false;
    const keys=[SaveManager.key,CareerProfile.key,ScenarioRecords.key];
    let backup;
    try{
      backup=keys.map(key=>[key,localStorage.getItem(key)]);
      for(const key of keys)localStorage.removeItem(key);
    }catch{
      if(backup)for(const [key,value] of backup){
        try{if(value!==null)localStorage.setItem(key,value);else localStorage.removeItem(key)}catch{}
      }
      this.modal('<h2>Could not reset progress</h2><p>Browser storage could not be updated. Check browser storage permissions before trying again.</p><button class="ghost" id="close-modal">Back</button>');
      return false;
    }
    this.audio.stopSpeech();
    this.campaign=null;
    this.career=new CareerProfile();
    this.scenarioRecords=new ScenarioRecords();
    this.interruptedResult=null;
    this.careerSaved=true;
    this.closeModal();
    this.menu();
    return true;
  }

  /** Bed om bekræftelse før en kampagne erstattes. */
  confirmNew(){this.modal('<h2>Start a new campaign?</h2><p>This replaces your existing story and squad save. Your career Level Score and rank are retained.</p><button id="confirm-new" class="primary">Start new campaign</button><button class="ghost" id="close-modal">Cancel</button>');this.bind('confirm-new',()=>this.newGame())}
  /** Opret og gem en ny kampagne. */
  newGame(){this.campaign=new Campaign();this.campaign.setCareerLevel(this.career.careerLevel);SaveManager.save(this.campaign);this.hq()}
  /** Vis og gem brugerindstillinger. */
  showSettings(scene=null){
    const settings=this.settings;
    const toggle=(key,label,detail='')=>'<label class="setting setting-option"><span>'+label+(detail?'<small>'+detail+'</small>':'')+'</span><input type="checkbox" data-setting="'+key+'" '+(settings[key]?'checked':'')+'></label>';
    const choice=(key,label,options)=>'<label class="setting setting-option"><span>'+label+'</span><select data-setting="'+key+'" class="difficulty-select">'+options.map(([value,name])=>'<option value="'+value+'" '+(String(settings[key])===String(value)?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
    this.modal('<h2>Settings</h2><h3 class="settings-section">Audio</h3>'+toggle('muted','Mute all sound')+toggle('speech','Dialogue and dispatch voices')+'<label class="setting setting-option"><span>Sound volume <b id="volume-value">'+settings.volume+'%</b></span><input type="range" min="0" max="100" value="'+settings.volume+'" data-setting="volume"></label><h3 class="settings-section">Gameplay</h3>'+toggle('fog','Fog of war','When off, the whole map and contacts are visible. Enemy eyesight still applies.')+choice('turnSpeed','Turn playback speed',[[.75,'0.75× (slow)'],[1,'1× (normal)'],[1.25,'1.25×'],[1.5,'1.5× (fast)']])+choice('difficulty','Campaign difficulty',Object.entries(DIFFICULTIES).map(([k,v])=>[k,v.label]))+choice('scenarioDifficulty','Scenario difficulty',Object.entries(DIFFICULTIES).map(([k,v])=>[k,v.label]))+'<h3 class="settings-section">Display & controls</h3>'+toggle('vision','Enemy eyesight overlay')+toggle('labels','Character names & status')+toggle('healthBars','HP and stamina bars')+toggle('effects','Combat visual effects')+toggle('motion','Decorative animations')+toggle('autoFocus','Center camera when selecting an officer')+choice('cameraZoom','Starting camera zoom',[[.8,'80%'],[1,'100%'],[1.2,'120%'],[1.4,'140%'],[1.6,'160%']])+'<p class="muted">Settings are saved locally. Scenario play with fog disabled does not set standard records. Difficulty applies from the next mission.</p><button class="ghost" id="reset-settings">Restore defaults</button><button class="primary" id="settings-done">Done</button>');
    document.querySelectorAll('[data-setting]').forEach(input=>{
      const key=input.dataset.setting;
      const apply=()=>{settings[key]=input.type==='checkbox'?input.checked:typeof DEFAULT_SETTINGS[key]==='number'?Number(input.value):input.value;if(key==='volume')$('#volume-value').textContent=settings.volume+'%';if(settings.muted||!settings.speech||!settings.volume)this.audio.stopSpeech();SaveManager.saveSettings(settings);scene?.applySettings(key)};
      input.addEventListener(input.type==='range'?'input':'change',apply);
    });
    this.bind('settings-done',()=>{if(scene)this.pauseMission(scene);else this.closeModal()});
    this.bind('reset-settings',()=>{Object.assign(settings,DEFAULT_SETTINGS);SaveManager.saveSettings(settings);if(scene)for(const key of ['fog','vision','cameraZoom'])scene.applySettings(key);this.showSettings(scene)});
  }
  /** Vis kampagnens betjente, stats, udstyr og næste mission. */
  hq(){
    if(this.activeScene){this.game.scene.stop('Mission');this.game.scene.start('Intro')}
    this.screen='hq';this.campaign.setCareerLevel(this.career.careerLevel);const c=this.campaign,m=missionFor(c.level,this.settings.difficulty,c.storyHistory);
    this.root.innerHTML=top('<button class="ghost" id="academy">Training center</button><button class="ghost" id="store">Item store</button><button class="ghost" id="menu">Main menu</button>')+
      '<div class="hq-layout"><section class="panel"><div class="kicker">Campaign · Headquarters</div><h2>'+c.rank+'</h2><div class="rank-progress"><span>'+(c.nextRank?'Next rank: <b>'+c.nextRank+'</b>':'Further ranks not configured')+'</span><button class="ghost" id="ranks">Rank ladder</button></div><div class="stats"><div class="stat"><span class="muted">Chapter</span><b>'+c.level+'</b></div><div class="stat"><span class="muted">Officers</span><b>'+c.roster.length+'</b></div></div><div class="wallet"><span>Available credits</span><b>'+c.credits.toLocaleString('en-US')+' CR</b></div>'+this.careerPanel()+'<h3>Active roster</h3>'+
      c.roster.map(o=>'<div class="officer"><div class="avatar officer-portrait portrait-'+characterRow('officer',o.id)+'" aria-hidden="true"></div><div><b>'+o.rank+' '+htmlText(o.name)+'</b><small>'+o.specialization.name+' · '+o.xp+' XP</small><br><small>'+o.specialization.ability+' — '+o.specialization.description+'</small><small class="loadout-summary">'+o.gear.weapon.name+' · '+o.gear.uniform.name+' · '+o.gear.armor.name+' · '+o.gear.equipment.name+'</small><button class="ghost loadout-button" data-loadout="'+o.id+'">Change loadout</button><button class="ghost loadout-button dossier-button" data-dossier="'+o.id+'">Experience</button><button class="ghost loadout-button" data-rename="'+o.id+'">Rename</button><button class="ghost loadout-button" data-training="'+o.id+'">Train</button></div></div>').join('')+
      '</section><section class="panel mission-card"><div class="kicker">'+CAMPAIGN_TITLE+'</div><h3>'+(c.completed?'Investigation closed':'Chapter '+c.level+' of '+CHAPTERS.length+' · '+m.name)+'</h3><div class="story-progress"><span style="width:'+Math.min(100,(c.level-1)/CHAPTERS.length*100)+'%"></span></div><button class="ghost" id="story-journal">Campaign dossier</button>'+(c.completed?'<div class="story-ending"><h3>Case closed</h3><p>'+CHAPTERS.at(-1).outcome+'</p><p>Return to the main menu for standalone scenarios or a new campaign.</p></div>':this.briefingContent(m)+'<label class="difficulty-label" for="difficulty">Difficulty</label><select class="difficulty-select" id="difficulty">'+Object.entries(DIFFICULTIES).map(([k,v])=>'<option value="'+k+'" '+(k===this.settings.difficulty?'selected':'')+'>'+v.label+'</option>').join('')+'</select><p class="muted" id="difficulty-info">'+m.difficulty.description+'</p><div class="stats"><div class="stat"><span class="muted">Suspects</span><b id="hq-enemies">'+m.enemyCount+'</b></div><div class="stat"><span class="muted">Civilians</span><b>'+m.civilianCount+'</b></div></div><div class="stat"><span class="muted">Completion reward</span><b>Level Score &amp; experience</b><span class="muted">Up to 100 Level Score, 100 base XP plus action XP per officer and '+missionReward(c.level)+'+ credits</span></div><button class="primary" id="deploy">Deploy unit</button>')+'</section></div>'+bottom;
    this.bind('story-journal',()=>this.storyJournal());if($('#difficulty')){$('#difficulty').value=DIFFICULTIES[this.settings.difficulty]?this.settings.difficulty:'normal';$('#difficulty').addEventListener('change',e=>{this.settings.difficulty=e.target.value;SaveManager.saveSettings(this.settings);const changed=missionFor(c.level,this.settings.difficulty,c.storyHistory);$('#difficulty-info').textContent=changed.difficulty.description;$('#hq-enemies').textContent=changed.enemyCount})};
    this.bind('academy',()=>this.academy(c.roster[0].id));this.bind('ranks',()=>this.rankLadder());this.bind('menu',()=>this.menu());this.bind('deploy',()=>this.deploy());this.bind('store',()=>this.store(c.roster[0].id));document.querySelectorAll('[data-loadout]').forEach(b=>b.onclick=()=>this.store(Number(b.dataset.loadout)));document.querySelectorAll('[data-dossier]').forEach(b=>b.onclick=()=>this.dossier(Number(b.dataset.dossier)));document.querySelectorAll('[data-rename]').forEach(b=>b.onclick=()=>this.renameOfficer(Number(b.dataset.rename)));document.querySelectorAll('[data-training]').forEach(b=>b.onclick=()=>this.academy(Number(b.dataset.training)))
  }
  /** Åbn navnefeltet. Gem først ved submit, og rul tilbage hvis lokal gemning fejler. */
  renameOfficer(officerId){
    const officer=this.campaign.roster.find(o=>o.id===officerId);if(!officer)return;
    const returnScreen=this.screen,previous=officer.name;
    this.modal('<div class="kicker">Officer profile</div><h2>Rename officer</h2><p>'+officer.rank+' · '+officer.specialization.name+'</p><form id="rename-form" class="rename-form"><label for="officer-name">Officer name</label><input id="officer-name" name="name" type="text" maxlength="28" autocomplete="off" required><p class="rename-error" id="rename-error" role="alert"></p><button class="primary" type="submit">Save name</button><button id="close-modal" class="ghost" type="button">Cancel</button></form>');
    const input=$('#officer-name');input.value=previous;input.focus();input.select();
    $('#rename-form').addEventListener('submit',event=>{
      event.preventDefault();
      if(!officer.rename(input.value)){$('#rename-error').textContent='Use 1–28 letters, numbers, spaces, hyphens, apostrophes or periods. At least one letter is required.';return}
      if(!SaveManager.save(this.campaign)){officer.name=previous;$('#rename-error').textContent='Unable to save in this browser. Your previous name is unchanged.';return}
      this.closeModal();this.audio.play('success');if(returnScreen==='store')this.store(officerId);else this.hq();
    });
  }
  /** Vis rangstigen. */
  rankLadder(){
    const current=this.career.careerLevel;
    this.modal('<div class="kicker">Campaign career</div><h2>Rank ladder</h2><p>Ranks require persistent Level Score, not completed chapter count. Higher rank thresholds will be defined later.</p><div class="rank-ladder">'+RANKS.map((rank,i)=>'<div class="rank-step '+(i+1===current?'current':i+1<current?'earned':'')+'"><span class="rank-number">'+String(i+1).padStart(2,'0')+'</span><b>'+rank+'</b><small>'+(i+1===current?'CURRENT RANK':i+1<current?'Achieved':LEVEL_THRESHOLDS[i]===undefined?'Not configured':LEVEL_THRESHOLDS[i]+' points')+'</small></div>').join('')+'</div><button class="primary" id="close-modal">Done</button>')
  }
  /** Vis individuel betjents erfaring, tjeneste og specialisering. */
  dossier(officerId){
    const o=this.campaign.roster.find(o=>o.id===officerId);if(!o)return;
    const m=o.modifiers,career=o.service;
    this.modal('<div class="kicker">Officer dossier</div><h2>'+o.rank+' '+htmlText(o.name)+'</h2><p>'+o.specialization.name+' · '+o.xp+' total XP</p><div class="rank-progress"><span>'+o.missionsCompleted+' successful operations</span><b>'+(o.nextRank?'Career next: '+o.nextRank:'Current configured career limit')+'</b></div><div class="dossier-stats"><div><b>'+m.maxHealth+'</b><span>Max HP</span></div><div><b>'+m.maxStamina+'</b><span>Max stamina</span></div><div><b>'+Math.round(m.accuracy*100)+'%</b><span>Accuracy</span></div></div><div class="career-summary"><span>Neutralized <b>'+career.neutralized+'</b></span><span>Arrests <b>'+career.arrests+'</b></span><span>Negotiated <b>'+career.negotiations+'</b></span><span>Hostage releases <b>'+career.hostageNegotiations+'</b></span><span>Civilians rescued <b>'+career.civiliansRescued+'</b></span><span>Career hit rate <b>'+(career.shots?Math.round(career.hits/career.shots*100)+'%':'—')+'</b></span></div><h3 class="store-section">Individual experience</h3>'+EXPERIENCE_TRACKS.map(t=>{const xp=o.experience[t.id],level=trackLevel(xp);return '<div class="xp-track"><div><b>'+t.name+'</b><small>Level '+level+' · '+xp+' XP</small></div><div class="xp-track-bar"><span style="width:'+(level>=10?100:xp%100)+'%"></span></div><p>'+t.description+'</p></div>'}).join('')+'<button class="primary" id="close-modal">Done</button>')
  }
  /** Returnér tiers og vis alle relevante, fiktive item-stats. */
  tierBadge(item){const tier=TIERS[item.tier];return '<span class="gear-tier" style="--tier:'+tier.color+'">'+tier.label+'</span>'}
  itemStats(item){
    const m=item.stats,stats=[];
    if(item.slot==='weapon')stats.push([m.weaponDamage,'HP/hit'],[m.cadence.toFixed(2),'attacks/s'],[Math.round(m.accuracy*100)+'%','accuracy'],[Math.round(m.weaponMobility*100)+'%','move speed']);
    if(item.slot==='uniform')stats.push([Math.round((1-m.concealment)*100)+'%','concealment bonus']);
    if(item.slot==='armor')stats.push([m.maxHealth,'Max HP'],[Math.round((1-m.damage)*100)+'%','protection'],[Math.round(m.speed*100)+'%','move speed']);
    if(item.slot==='equipment'){if(m.vision)stats.push(['+'+m.vision,'vision']);if(m.resolveBonus)stats.push(['+'+m.resolveBonus,'resolve']);if(m.medkit)stats.push(['1','medical kit']);if(!stats.length)stats.push(['Standard','comms'])}
    return '<div class="weapon-stats">'+stats.map(([value,label])=>'<span><b>'+value+'</b> '+label+'</span>').join('')+'</div>';
  }
  /** Atlasudsnit: uniformer, beskyttelsesveste og gadgets er originale produktbilleder. */
  gearVisual(item){
    const {atlas,frame}=item.art;
    if(atlas==='weapon')return '<div class="gear-art illustrated-weapon"><img src="'+weaponArt(frame)+'" alt="'+item.name+'"></div>';
    const rows=atlas==='uniform'?2:4,x=frame%3*50,y=Math.floor(frame/3)*100/(rows-1);
    return '<div class="gear-art atlas-'+atlas+'" role="img" aria-label="'+item.name+'" style="background-position:'+x+'% '+y+'%"></div>';
  }
  /** Vis butik og udstyr for valgt betjent. Kategorier og tiers kan filtreres uden at miste køb. */
  store(officerId,message=''){
    const c=this.campaign,officer=c.roster.find(o=>o.id===officerId)||c.roster[0],slotNames={weapon:'Weapons',uniform:'Uniforms',armor:'Body armor',equipment:'Special equipment'};
    this.storeFilter??={slot:'all',tier:'all',ownedOnly:false};
    const filter=this.storeFilter,oldScroll=$('#store-items')?.scrollTop||0;this.screen='store';
    const visible=filterGear({...filter,inventory:officer.inventory});
    this.root.innerHTML=top('<button class="ghost" id="back-hq">Headquarters</button>')+
      '<div class="store-layout"><section class="panel store-personnel"><div class="kicker">Armory &amp; item store</div><h2>Officer loadout</h2><div class="wallet"><span>Balance</span><b>'+c.credits.toLocaleString('en-US')+' CR</b></div><label class="difficulty-label" for="store-officer">Select officer</label><select class="difficulty-select" id="store-officer">'+c.roster.map(o=>'<option value="'+o.id+'" '+(o.id===officer.id?'selected':'')+'>'+o.rank+' '+htmlText(o.name)+'</option>').join('')+'</select><div class="loadout-preview"><div class="uniform-preview realistic-uniform portrait-'+characterRow('officer',officer.id)+'" aria-hidden="true"></div><div><h3>'+officer.rank+' '+htmlText(officer.name)+'</h3><span class="muted">'+officer.specialization.name+'</span></div></div>'+
      SLOTS.map(slot=>'<div class="equipped-slot equipped-tier"><span>'+slot+'</span><div><b>'+officer.gear[slot].name+'</b>'+this.tierBadge(officer.gear[slot])+'</div></div>').join('')+
      '<div class="store-modifiers"><span>Max health</span><b>'+officer.modifiers.maxHealth+' HP</b><span>Max stamina</span><b>'+officer.modifiers.maxStamina+'</b><span>Accuracy</span><b>'+Math.round(officer.modifiers.accuracy*100)+'%</b><span>Damage per hit</span><b>'+officer.modifiers.weaponDamage+' HP</b><span>Attack speed</span><b>'+officer.modifiers.cadence.toFixed(2)+'/s</b><span>Concealment</span><b>'+Math.round((1-officer.modifiers.concealment)*100)+'%</b><span>Protection</span><b>'+Math.round((1-officer.modifiers.damage)*100)+'%</b></div><p class="muted">Items are owned individually. Purchases equip immediately and are saved.</p><button class="ghost" id="store-dossier">Experience</button><button class="ghost" id="store-rename">Rename officer</button><button class="ghost" id="store-training">Training center</button></section>'+
      '<section class="panel store-items" id="store-items"><div class="store-heading"><div><div class="kicker">Available equipment</div><h2>Item store</h2></div><div class="store-balance">'+c.credits.toLocaleString('en-US')+' CR</div></div><div class="gear-filters"><label>Category<select id="gear-slot" class="difficulty-select">'+[['all','All categories'],...Object.entries(slotNames)].map(([key,label])=>'<option value="'+key+'" '+(key===filter.slot?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Tier<select id="gear-tier" class="difficulty-select">'+[['all','All tiers'],...Object.entries(TIERS).map(([key,t])=>[key,t.label])].map(([key,label])=>'<option value="'+key+'" '+(key===filter.tier?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label class="gear-owned"><input type="checkbox" id="gear-owned" '+(filter.ownedOnly?'checked':'')+'> Owned only</label></div><p class="store-message" role="status">'+(message||visible.length+' items · '+htmlText(officer.name))+'</p>'+
      (visible.length?SLOTS.filter(slot=>visible.some(i=>i.slot===slot)).map(slot=>'<h3 class="store-section">'+slotNames[slot]+'</h3><div class="item-grid gear-grid">'+visible.filter(item=>item.slot===slot).map(item=>{const equipped=officer.loadout[slot]===item.id,owned=officer.inventory.includes(item.id),affordable=c.credits>=item.price;return '<article class="item-card tier-card '+(equipped?'equipped':'')+'" style="--tier:'+TIERS[item.tier].color+'">'+this.gearVisual(item)+'<div class="item-details">'+this.tierBadge(item)+'<h4>'+item.name+'</h4><p>'+item.description+'</p>'+this.itemStats(item)+'<div class="item-action"><b>'+(owned?'Owned':item.price.toLocaleString('en-US')+' CR')+'</b><button class="'+(equipped?'ghost':'primary')+' item-button" data-item="'+item.id+'" '+(equipped||!owned&&!affordable?'disabled':'')+'>'+(equipped?'Equipped':owned?'Equip':affordable?'Buy &amp; equip':'Not enough CR')+'</button></div></div></article>'}).join('')+'</div>').join(''):'<p class="muted">No equipment matches these filters.</p>')+
      '</section></div>'+bottom;
    const items=$('#store-items');if(items)items.scrollTop=oldScroll;
    this.bind('back-hq',()=>this.hq());this.bind('store-dossier',()=>this.dossier(officer.id));this.bind('store-rename',()=>this.renameOfficer(officer.id));this.bind('store-training',()=>this.academy(officer.id));$('#store-officer').addEventListener('change',e=>this.store(Number(e.target.value)));
    for(const [id,key] of [['gear-slot','slot'],['gear-tier','tier'],['gear-owned','ownedOnly']])$('#'+id).addEventListener('change',e=>{filter[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;$('#store-items').scrollTop=0;this.store(officer.id)});
    document.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{const r=c.buyAndEquip(officer.id,b.dataset.item),item=ITEMS.find(i=>i.id===b.dataset.item);if(r.ok){SaveManager.save(c);this.audio.play('success');this.store(officer.id,item.name+(r.spent?' purchased and equipped (−'+r.spent+' CR).':' equipped.'))}else this.store(officer.id,r.reason)});
  }
  /** Training center: hvert kursus har tre permanente individuelle niveauer. */
  academy(officerId,message=''){
    const c=this.campaign,o=c.roster.find(x=>x.id===officerId)||c.roster[0];this.screen='academy';
    this.root.innerHTML=top('<button class="ghost" id="back-hq">Headquarters</button>')+
    '<div class="store-layout academy-layout"><section class="panel store-personnel"><div class="kicker">Personnel development</div><h2>Training center</h2><div class="wallet"><span>Available credits</span><b>'+c.credits.toLocaleString('en-US')+' CR</b></div><label class="difficulty-label" for="training-officer">Select officer</label><select class="difficulty-select" id="training-officer">'+c.roster.map(x=>'<option value="'+x.id+'" '+(x.id===o.id?'selected':'')+'>'+x.rank+' '+htmlText(x.name)+'</option>').join('')+'</select><div class="loadout-preview"><div class="uniform-preview realistic-uniform portrait-'+characterRow('officer',o.id)+'"></div><div><h3>'+htmlText(o.name)+'</h3><span class="muted">'+o.specialization.name+'</span></div></div><div class="store-modifiers"><span>Completed levels</span><b>'+Object.values(o.training).reduce((a,b)=>a+b,0)+' / 15</b><span>Accuracy</span><b>'+Math.round(o.modifiers.accuracy*100)+'%</b><span>Stamina</span><b>'+o.modifiers.maxStamina+'</b><span>Protection</span><b>'+Math.round((1-o.modifiers.damage)*100)+'%</b></div><p class="muted">Training bonuses stay with this officer and stack with experience and gear. Courses use fictional game mechanics.</p><button id="academy-store" class="ghost">Item store</button></section><section class="panel store-items"><h2>Available schools</h2><p role="status" class="store-message">'+(message||'Choose an individual training course.')+'</p><div class="training-grid">'+TRAINING_COURSES.map(course=>{const level=o.training[course.id],price=trainingPrice(course,level);return '<article class="training-card"><div class="training-head"><h3>'+course.name+'</h3><span>Level '+level+' / '+course.maxLevel+'</span></div><div class="course-progress">'+Array.from({length:course.maxLevel},(_,i)=>'<span class="'+(i<level?'complete':'')+'"></span>').join('')+'</div><p>'+course.description+'</p><div class="training-effect">'+course.effect+'</div><button class="primary" data-course="'+course.id+'" '+(price===null||c.credits<price?'disabled':'')+'>'+(price===null?'Completed':c.credits<price?'Requires '+price+' CR':'Train level '+(level+1)+' · '+price+' CR')+'</button></article>'}).join('')+'</div></section></div>'+bottom;
    this.bind('back-hq',()=>this.hq());this.bind('academy-store',()=>this.store(o.id));$('#training-officer').onchange=e=>this.academy(Number(e.target.value));
    document.querySelectorAll('[data-course]').forEach(b=>b.onclick=()=>{const r=c.train(o.id,b.dataset.course);if(r.ok){SaveManager.save(c);this.audio.play('success');this.academy(o.id,'Training level '+r.level+' completed (−'+r.spent+' CR).')}else this.academy(o.id,r.reason)});
  }
  /** Start kampagnemissionen. */
  deploy(confirmed=false,difficulty=this.settings.difficulty){
    if(this.campaign.completed)return;
    const key=careerKey('campaign',this.campaign.level,difficulty);
    this.launchCareer(key,confirmed,attempt=>this.openMission({campaign:this.campaign,difficulty,attemptId:attempt.id}),()=>this.deploy(true,difficulty));
  }
  /** Byg missionens HTML-overlay med kort, tursystem, mål, kontakter og kontroller. */
  missionHud(scene){
    const sim=scene.sim;
    // Kun et lille HUD er synligt som standard. Alle detaljer ligger i en fælles menu,
    // som kan åbnes med M eller touch uden at sætte selve simulationen på pause.
    this.hudTab='orders';
    this.root.innerHTML='<div class="tactical-hud" id="tactical-hud"><header class="compact-head"><div class="compact-mission"><strong>'+scene.mission.name+'</strong><span>'+scene.mission.district+' · '+scene.mission.difficulty.label+'</span><span id="career-live"></span></div>'+
      '<section class="turn-panel" id="turn-panel" aria-label="Turn status"><div class="turn-state"><span id="round-number">ROUND 1</span><strong id="phase-label">PLAN YOUR TURN</strong><small id="phase-detail">Assign orders before executing.</small><div class="turn-meter"><span id="turn-progress"></span></div></div><button class="primary execute-turn" id="execute-turn">Execute (T)</button></section>'+
      '<button class="ghost compact-menu" id="mission-menu-toggle" aria-expanded="false" aria-controls="mission-menu" title="Toggle menu (M)"><span aria-hidden="true">☰</span> Menu <kbd>M</kbd></button></header>'+
      '<aside class="mission-menu panel" id="mission-menu" aria-label="Mission menu" hidden><div class="drawer-head"><h3>Command menu</h3><button class="ghost" id="close-mission-menu" aria-label="Close menu">✕</button></div><nav class="drawer-tabs" aria-label="Menu sections">'+[['orders','Orders'],['squad','Squad'],['mission','Mission'],['map','Map'],['contacts','Contacts']].map(([id,label])=>'<button class="ghost" data-menu-tab="'+id+'" aria-pressed="'+(id==='orders')+'">'+label+'</button>').join('')+'</nav><div class="drawer-body">'+
      '<div class="action-box command-box" data-menu-panel="orders"><p id="instruction"></p><div class="live-loadout" id="live-loadout"></div><div class="command-buttons"><button class="ghost cmd" id="group">All units</button><button class="ghost cmd" id="auto" title="Move / auto (X)">Move / auto (X)</button><button class="ghost cmd" id="engage">Engage</button><button class="ghost cmd" id="negotiate">Negotiate</button><button class="ghost cmd" id="arrest">Arrest</button><button class="ghost cmd" id="cover">Cover</button><button class="ghost cmd" id="door" title="Doors (D)">Doors (D)</button><button class="ghost cmd" id="hold">Hold</button><button class="ghost cmd" id="sprint">Sprint</button><button class="primary skill-button" id="skill"></button><button class="ghost kit-button" id="kit" hidden>Medical kit</button></div></div>'+
      '<div class="squad" id="squad" data-menu-panel="squad" hidden>'+sim.units.map((u,i)=>'<button data-unit="'+i+'" class="unit-btn"><b>'+htmlText(u.officer.name)+'</b><small class="unit-rank">'+u.officer.rank+'</small><small>'+u.officer.specialization.name+'</small><div class="unit-health" aria-label="Health"><span id="health-'+i+'" style="width:100%"></span></div><div class="unit-stamina" aria-label="Stamina"><span id="stamina-'+i+'" style="width:100%"></span></div><small id="unit-order-'+i+'">Ready</small></button>').join('')+'</div>'+
      '<section class="panel objective-panel" data-menu-panel="mission" hidden><h3>MISSION STATUS</h3><details class="live-story"><summary>Operation briefing</summary>'+this.briefingContent(scene.mission)+'</details><div class="objective-summary"><b id="objective-title"></b><span id="objective-detail"></span>'+(scene.scenarioId?'<span id="scenario-clock"></span>':'')+'</div><div class="enemy-tally"><div class="tally hostile"><span>Hostile</span><b id="hostile-count">0</b></div><div class="tally surrendered"><span>Surrendered</span><b id="surrender-count">0</b></div><div class="tally arrested"><span>Arrested</span><b id="arrested-count">0</b></div><div class="tally down"><span>Neutralized</span><b id="neutralized-count">0</b></div></div><div class="intel"><span><i class="dot green"></i> Evacuated</span><b id="civilian-count"></b><span><i class="dot blue"></i> Officers active</span><b id="active-count"></b><span><i class="dot blue"></i> In cover</span><b id="cover-count"></b><span><i class="dot red"></i> Detected</span><b id="spotted-count"></b></div><div class="progress"><div id="completion" style="width:0%"></div></div><div class="event-info"><strong id="event-title">Mission briefing</strong><span id="event-detail"></span></div><div class="radio-log" id="radio-log"></div></section>'+
      '<section class="panel city-map" id="city-map" data-menu-panel="map" hidden><div class="city-map-heading"><b>CITY MAP</b><span id="explored-count">0% explored</span></div><canvas id="minimap" width="246" height="246" aria-label="Explored city overview; click to move camera"></canvas><div class="map-tools"><button id="zoom-out" class="ghost" aria-label="Zoom out">−</button><button id="focus-unit" class="ghost" title="Return camera to selected officer">Focus</button><button id="zoom-in" class="ghost" aria-label="Zoom in">+</button></div><div class="map-intel" id="map-intel"></div><small class="map-help">Drag map to pan · tap overview to relocate</small>'+((sim.layout.rooms||[]).length?'<div class="room-list" id="room-list"><h3>Rooms</h3>'+sim.layout.rooms.map((r,i)=>'<button class="ghost room-entry" data-room="'+i+'"><span>'+htmlText(r.name)+'</span><small id="room-state-'+i+'">Not checked</small></button>').join('')+'</div>':'')+((sim.layout.doors||[]).length?'<div class="room-list" id="door-list"><h3>Doors</h3>'+sim.layout.doors.map((d,i)=>'<button class="ghost room-entry" data-door="'+i+'"><span>'+htmlText(d.name)+'</span><small id="door-state-'+i+'">Unverified</small></button>').join('')+'</div>':'')+'</section>'+
      '<section class="panel target-panel" id="target-panel" data-menu-panel="contacts" hidden><h3>CONTACTS</h3><div class="contact-list">'+sim.enemies.map(e=>'<button class="contact enemy-contact state-unknown" disabled data-enemy="'+e.id+'"><span>'+(scene.mission.priorityId===e.id?'Priority S'+e.id:'Suspect '+e.id)+'</span><small class="contact-state" id="enemy-state-'+e.id+'">Not located</small></button>').join('')+sim.civilians.map(c=>'<button class="contact civilian-contact state-unknown" disabled data-civilian="'+c.id+'"><span>Civilian '+c.id+'</span><small class="contact-state" id="civilian-state-'+c.id+'">Not located</small></button>').join('')+'</div></section>'+
      '</div><div class="drawer-tools"><button class="ghost" id="vision-toggle" title="Toggle eye sight overlay" aria-pressed="true">Sight (V)</button><button class="ghost" id="pause">Pause</button></div></aside>'+
      '<div class="compact-bottom">'+(scene.mission.hostageScene?'<button class="hostage-ledger" id="hostage-ledger" title="Open hostage register"><b id="hostage-total">15 HOSTAGES</b><span id="hostage-counts"></span><span id="hostage-slots"></span></button><button class="ghost response-button" id="respond-demand" hidden>Respond to demand</button>':'')+'<div class="field-navigation"><span id="field-location">'+htmlText(scene.sim.layout.name||scene.mission.district)+'</span><button class="ghost" id="field-team" title="Focus selected officer (R)">Team</button><button class="ghost" id="field-scene" title="Focus operation location (I)">Scene</button><button class="ghost" id="field-door" title="Select door (D)">Doors</button><button class="ghost zoom-field" id="field-minus" aria-label="Zoom out">−</button><button class="ghost zoom-field" id="field-plus" aria-label="Zoom in">+</button></div><button class="compact-alert" id="event-alert" hidden title="View current mission event"></button><div class="mini-unit-bar"><button class="ghost unit-step" id="prev-unit" aria-label="Previous officer">‹</button><button class="mini-unit" id="mini-unit" title="Open squad overview"><b id="mini-name"></b><span id="mini-stats"></span><span id="mini-order"></span></button><button class="ghost unit-step" id="next-unit" aria-label="Next officer">›</button><button class="ghost mini-orders" id="quick-orders">Orders</button></div></div></div>';
    if(scene.mission.hostageScene) {
      this.bind('hostage-ledger',()=>this.toggleMissionMenu(true,'contacts'));
      $('#negotiate').textContent='Negotiate (visible suspect)';
      $('#negotiate').insertAdjacentHTML('afterend',
        '<button class="ghost cmd" id="bank-dialogue-order">Negotiate with bank</button>');
      $('#respond-demand').insertAdjacentHTML('beforebegin',
        '<button class="primary response-button bank-radio-primary" id="bank-dialogue">Negotiate with bank</button>');
      const planDialogue=()=>this.openBankDialogue(scene);
      this.bind('bank-dialogue',planDialogue);
      this.bind('bank-dialogue-order',planDialogue);
    }
    this.bind('field-door',()=>scene.setMode(scene.mode==='door'?'auto':'door'));this.bind('field-team',()=>scene.focusUnit());this.bind('field-scene',()=>scene.focusIncident());this.bind('field-minus',()=>scene.zoomBy(-.15));this.bind('field-plus',()=>scene.zoomBy(.15));
    this.bind('respond-demand',()=>this.openBankDialogue(scene));
    this.bind('pause',()=>{this.toggleMissionMenu(false);this.pauseMission(scene)});this.bind('execute-turn',()=>{this.toggleMissionMenu(false);scene.executeTurn()});
    this.bind('mission-menu-toggle',()=>this.toggleMissionMenu());
    this.bind('close-mission-menu',()=>this.toggleMissionMenu(false));
    this.bind('mini-unit',()=>this.toggleMissionMenu(true,'squad'));
    this.bind('quick-orders',()=>this.toggleMissionMenu(true,'orders'));
    this.bind('event-alert',()=>this.toggleMissionMenu(true,'mission'));
    this.bind('prev-unit',()=>this.stepOfficer(scene,-1));this.bind('next-unit',()=>this.stepOfficer(scene,1));
    document.querySelectorAll('[data-menu-tab]').forEach(b=>b.onclick=()=>this.showMissionTab(b.dataset.menuTab));
    this.bind('zoom-in',()=>scene.zoomBy(.15));this.bind('zoom-out',()=>scene.zoomBy(-.15));this.bind('focus-unit',()=>scene.focusUnit());
    $('#minimap').addEventListener('pointerdown',e=>{const r=e.currentTarget.getBoundingClientRect();scene.centerMap((e.clientX-r.left)/r.width*scene.sim.layout.size,(e.clientY-r.top)/r.height*scene.sim.layout.size)});
    this.bind('vision-toggle',()=>scene.toggleVision());this.bind('cover',()=>{scene.setMode('cover');this.toggleMissionMenu(false)});this.bind('kit',()=>scene.useKit());
    // Valg af målrettet ordre lukker menuen, så spilleren kan vælge målet på kortet.
    for(const mode of ['auto','engage','negotiate','arrest','door'])this.bind(mode,()=>{scene.setMode(mode);this.toggleMissionMenu(false)});
    document.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{const r=sim.layout.rooms[Number(b.dataset.room)];scene.centerMap(r.x+r.w/2,r.y+r.d/2);this.toggleMissionMenu(false)});
    document.querySelectorAll('[data-door]').forEach(b=>b.onclick=()=>{const d=sim.layout.doors[Number(b.dataset.door)];if(scene.targetDoor(d.id)){scene.centerMap(d.cells[0].x+.5,d.cells[0].y+.5);this.toggleMissionMenu(false)}});
    this.bind('group',()=>scene.toggleGroup());this.bind('hold',()=>scene.command('hold'));this.bind('sprint',()=>scene.toggleSprint());this.bind('skill',()=>scene.useSkill());
    document.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{scene.select(Number(b.dataset.unit));this.toggleMissionMenu(false)});
    document.querySelectorAll('[data-enemy]').forEach(b=>b.onclick=()=>{scene.target('enemy',Number(b.dataset.enemy));this.toggleMissionMenu(false)});
    document.querySelectorAll('[data-civilian]').forEach(b=>b.onclick=()=>{scene.target('civilian',Number(b.dataset.civilian));this.toggleMissionMenu(false)});
    this.updateMission(scene)
  }
  /** Afspil kun matchende indtalte replikker, og fortæl spilleren ved lydfejl. */
  playBankVoices(lines){
    const status=$('#bank-voice-status');
    const messages={
      loading:'Loading voices…',
      playing:'Voice playing…',
      complete:'',
      muted:'Voices are disabled in Settings.',
      blocked:'Playback blocked. Select Replay voice.',
      missing:'No matching recording for a line. Text is still available.'
    };
    this.audio.playBankDialogue(lines,state=>{
      if(status)status.textContent=messages[state]||'';
    });
  }

  /** Samtalen kan genlæses, men hver replik afregnes kun én gang. */
  bankHistory(sim,contactId){
    const items=sim.dialogueHistory.filter(item=>item.contactId===contactId);
    if(!items.length)return '';
    return '<details class="dialogue-history"><summary>Conversation history ('+items.length+')</summary>'+
      items.map(item=>'<div class="dialogue-history-row"><small>Round '+item.round+'</small>'+
        '<p><b>'+htmlText(item.officer)+':</b> '+htmlText(item.line)+'</p>'+
        '<p><b>Bank suspect:</b> '+htmlText(item.reply)+'</p></div>').join('')+
      '</details>';
  }

  /** Fem reelle valg. Se bankens krav og den seneste reaktion før beslutningen. */
  openBankDialogue(scene, contactId=null) {
    if(scene.openingActive||scene.paused||scene.finished||!scene.sim.planning||!scene.activeUnit||scene.activeUnit.hp<=0) return;
    const sim=scene.sim, officer=scene.activeUnit, offer=sim.getDialogueOffer(contactId);
    if(!offer) return;
    if([...sim.plans].some(([id,plan])=>id!==officer.id&&plan.type==='bank-dialogue')) {
      scene.feedback='Dialogue already assigned to another officer.';
      scene.feedbackUntil=Date.now()+5500;
      this.updateMission(scene);
      return;
    }
    scene.group=false;
    scene.paused=true;
    this.toggleMissionMenu(false);
    this.updateMission(scene);

    const latest=offer.prompt===offer.demandText?'':'<div class="dialogue-bubble"><strong>Latest suspect reply</strong><p>'+htmlText(offer.prompt)+'</p></div>';
    this.modal('<div class="kicker">NEGOTIATION · ROUND '+sim.round+'</div>'+
      '<h2>Choose your response</h2><p>Choose a reply, then speak and execute the round, or queue it alongside other orders.</p><p>'+htmlText(officer.officer.name)+' · Dialogue score '+sim.dialogueScore+'</p>'+
      '<div class="dialogue-bubble bank-demand"><strong>Current demand · '+htmlText(offer.demandTitle)+'</strong><p>'+htmlText(offer.demandText)+'</p></div>'+
      latest+
      '<p class="dialogue-state">Trust '+offer.trust+'/100 · '+htmlText(sim.negotiationState.toUpperCase())+'</p>'+
      this.bankHistory(sim,offer.contactId)+
      '<div class="dialogue-options">'+offer.options.map((option,i)=>
        '<button class="ghost" id="dialogue-option-'+i+'">'+htmlText(option.text)+'</button>').join('')+'</div>'+
      '<p class="bank-voice-status" id="bank-voice-status" role="status"></p>'+
      '<button class="primary" id="speak-dialogue" disabled>Speak &amp; execute turn</button>'+
      '<button class="ghost" id="plan-dialogue" disabled>Queue reply and plan other orders</button>'+
      '<button class="ghost" id="replay-dialogue">Replay voice</button><button class="ghost" id="cancel-dialogue">Plan other orders</button>');
    const speak=()=>this.playBankVoices(offer.promptVoices);
    // Historikken vises, men dialogens sidste replik afspilles ikke igen automatisk.
    this.bind('replay-dialogue',speak);
    this.bind('cancel-dialogue',()=>{this.audio.stopSpeech();scene.paused=false;this.closeModal();this.updateMission(scene)});
    let selected=null;
    offer.options.forEach((option,i)=>this.bind('dialogue-option-'+i,()=>{
      selected=option;
      offer.options.forEach((_,n)=>{
        const button=$('#dialogue-option-'+n);
        if(button){
          button.classList.toggle('selected',n===i);
          button.setAttribute('aria-pressed',String(n===i));
        }
      });
      $('#speak-dialogue').disabled=false;
      $('#plan-dialogue').disabled=false;
    }));
    const submit=execute=>{
      if(!selected||!sim.order(officer.id,'bank-dialogue',{contactId:offer.contactId,optionId:selected.id}))return;
      this.audio.stopSpeech();scene.paused=false;this.closeModal();this.updateMission(scene);
      if(execute)scene.executeTurn();
    };
    this.bind('speak-dialogue',()=>submit(true));
    this.bind('plan-dialogue',()=>submit(false));
  }

  /** Vis både den valgte replik og bankens konkrete reaktion. */
  presentBankDialogue(scene, exchange) {
    scene.paused=true;
    const sign=exchange.points>0?'+':'';
    this.updateMission(scene);
    this.modal('<div class="kicker">NEGOTIATION · ROUND '+exchange.round+'</div><h2>Bank response</h2>'+
      '<p>Current demand: '+htmlText(exchange.demandTitle)+'</p>'+
      '<div class="dialogue-bubble"><strong>'+htmlText(exchange.officer)+'</strong><p>'+htmlText(exchange.line)+'</p></div>'+
      '<div class="dialogue-bubble"><strong>Bank suspect</strong><p>'+htmlText(exchange.reply)+'</p></div>'+
      '<p><b>Dialogue points: '+sign+exchange.points+' · Total: '+exchange.total+'</b></p>'+
      '<p>Trust '+exchange.trust+'/100 · Resolve '+exchange.resolve+'/'+exchange.maxResolve+' · '+htmlText(exchange.state.toUpperCase())+'</p>'+
      '<p class="bank-voice-status" id="bank-voice-status" role="status"></p>'+
      '<button class="ghost" id="replay-dialogue">Replay dialogue</button>'+
      (exchange.surrendered?'<p class="dialogue-state">Suspect surrendered. Select Arrest when the contact is visible.</p>':'')+
      '<button class="primary" id="continue-dialogue-turn">'+(exchange.surrendered?'Continue turn':'Continue negotiation')+'</button>'+
      '<button class="ghost" id="plan-after-dialogue">Finish turn and plan other orders</button>');
    const speak=()=>this.playBankVoices([exchange.officerVoice,...exchange.replyVoices]);
    speak();
    this.bind('replay-dialogue',speak);
    const resume=continueTalking=>{
      scene.resumeBankContact=continueTalking&&!exchange.surrendered?exchange.contactId:null;
      this.audio.stopSpeech();scene.paused=false;this.closeModal();this.updateMission(scene);
    };
    this.bind('continue-dialogue-turn',()=>resume(true));
    this.bind('plan-after-dialogue',()=>resume(false));
  }

  /** Åbn/luk kompakt missionsmenu. Skjult er standard; spillet fortsætter uændret. */
  toggleMissionMenu(open,tab){
    const menu=$('#mission-menu'),button=$('#mission-menu-toggle');
    if(!menu||!button)return false;
    const visible=open??menu.hidden;
    menu.hidden=!visible;
    button.setAttribute('aria-expanded',String(visible));
    if(visible)this.showMissionTab(tab||this.hudTab||'orders');
    if(!visible&&menu.contains(document.activeElement))button.focus({preventScroll:true});
    return visible;
  }
  /** Vis kun én menu-sektion ad gangen, uden at oprette nye DOM-elementer. */
  showMissionTab(tab){
    if(!['orders','squad','mission','map','contacts'].includes(tab))return;
    this.hudTab=tab;
    document.querySelectorAll('[data-menu-panel]').forEach(panel=>panel.hidden=panel.dataset.menuPanel!==tab);
    document.querySelectorAll('[data-menu-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.menuTab===tab)));
    if(tab==='map'&&this.activeScene)this.drawMinimap(this.activeScene);
  }
  /** Skift mellem aktive betjente med to små knapper; spring ukampdygtige over. */
  stepOfficer(scene,direction){
    for(let n=1;n<=scene.units.length;n++){
      const index=(scene.selected+direction*n+scene.units.length)%scene.units.length;
      if(scene.units[index].hp>0){scene.select(index);return}
    }
  }
  /** Opsætter en kontakt, der er kommet til under en dynamisk missionshændelse. */
  ensureContact(scene,kind,entity){
    let b=document.querySelector('[data-'+kind+'="'+entity.id+'"]');
    if(b)return b;
    b=document.createElement('button');b.className='contact '+kind+'-contact state-unknown';
    b.dataset[kind]=entity.id;b.disabled=true;
    const label=document.createElement('span');label.textContent=(kind==='civilian'?'Civilian ':'Suspect ')+entity.id;
    const state=document.createElement('small');state.className='contact-state';state.id=kind+'-state-'+entity.id;state.textContent='Not located';
    b.append(label,state);b.onclick=()=>{scene.target(kind,entity.id);this.toggleMissionMenu(false)};
    $('#target-panel .contact-list').append(b);return b;
  }
  /** Binder simulationens tilstand til HTML-interface: runde, mission, betjente, kontakter. */
  updateMission(scene){
    if(!$('#hostile-count'))return;const sim=scene.sim,s=sim.stats,u=scene.activeUnit;
    const planning=sim.planning;
    if($('#career-live'))$('#career-live').textContent='Level '+this.career.careerLevel+' · Score '+this.career.levelScore+(this.career.projectedScore!==this.career.levelScore?' · Pending '+(this.career.projectedScore-this.career.levelScore):'');
    $('#round-number').textContent='ROUND '+sim.round;
    $('#phase-label').textContent=sim.result?'MISSION ENDED':planning?'PLAN':sim.phase==='player'?'PLAYER TURN':'ENEMY TURN';
    $('#phase-detail').textContent=planning?'Set orders for each officer. Time is paused.':sim.result?'Operation concluded.':sim.phase==='player'?'Officers acting · '+sim.phaseRemaining.toFixed(1)+'s':'Enemy response · '+sim.phaseRemaining.toFixed(1)+'s';
    $('#turn-panel').dataset.phase=sim.phase;
    $('#turn-progress').style.width=(planning?100:Math.max(0,100*sim.phaseRemaining/(sim.phaseDuration||1)))+'%';
    $('#execute-turn').disabled=!planning||scene.finished||scene.paused;
    $('#execute-turn').textContent=planning?'Execute (T)':sim.phase==='player'?'Executing…':'Enemy turn…';
    $('#event-title').textContent=sim.eventNotice.title+(sim.eventNotice.round?' · R'+sim.eventNotice.round:'');
    $('#event-detail').textContent=sim.eventNotice.detail;
    for(const id of ['auto','engage','negotiate','arrest','cover','hold','group','door'])$('#'+id).disabled=!planning;

    $('#hostile-count').textContent=s.hostile;$('#surrender-count').textContent=s.surrendered;$('#arrested-count').textContent=s.arrested;$('#neutralized-count').textContent=s.neutralized;$('#civilian-count').textContent=s.safe+'/'+s.civilians;$('#active-count').textContent=s.officers+'/'+sim.units.length;$('#cover-count').textContent=sim.units.filter(u=>u.hp>0&&u.inCover).length;$('#spotted-count').textContent=sim.units.filter(u=>u.hp>0&&u.detected).length;$('#vision-toggle').classList.toggle('active-command',scene.showVision);$('#vision-toggle').setAttribute('aria-pressed',String(scene.showVision));
    if(scene.mission.hostageScene){
      const states=sim.civilians.map(c=>contactStatus(sim,'civilian',c));
      const known=states.filter(x=>x.visible||x.known).length;
      $('#hostage-total').textContent=sim.civilians.length+' HOSTAGES';
      $('#hostage-counts').textContent=s.safe+' safe · '+known+' located · '+sim.negotiationState.toUpperCase()+(s.lost?' · '+s.lost+' LOST':'');
      const dialogue=sim.bankDialogueContact;
      const assignedDialogue=[...sim.plans].find(([,plan])=>plan.type==='bank-dialogue');
      const ownDialogue=assignedDialogue?.[0]===u?.id;
      for(const id of ['bank-dialogue','bank-dialogue-order']) {
        const button=$('#'+id);
        if(!button) continue;
        button.disabled=!planning||scene.openingActive||scene.paused||scene.finished||!u||u.hp<=0||!dialogue||!!assignedDialogue;
        button.textContent=!dialogue?'Locate next suspect':ownDialogue?'Dialogue planned':assignedDialogue?'Dialogue assigned':'Negotiate with bank';
        button.title=dialogue
          ? 'Choose one of five responses, then speak and execute the turn.'
          : 'The previous contact is resolved. Locate other suspects or arrest surrendered contacts.';
      }
      const response=$('#respond-demand');
      if(response){
        response.hidden=sim.negotiationState==='calm'||!!sim.result;
        response.disabled=!planning||scene.openingActive||scene.paused||scene.finished||!u||u.hp<=0||!dialogue||!!assignedDialogue;
        response.textContent=ownDialogue?'Response planned':'Choose crisis response';
      }
      $('#hostage-ledger').classList.toggle('critical',sim.negotiationState==='critical');
      $('#hostage-slots').innerHTML=states.map((x,i)=>'<i class="'+(sim.civilians[i].state==='lost'?'lost':sim.civilians[i].atRisk&&x.visible?'risk':x.state==='safe'?'safe':x.state==='evacuating'?'escort':x.visible?'seen':'unknown')+'" aria-label="Hostage '+(i+1)+' · '+x.label+'"></i>').join('');
    }
    const goal=sim.objective;$('#objective-title').textContent=goal.title;$('#objective-detail').textContent=goal.detail+' · Injury '+sim.quality.damage+' HP';$('#completion').style.width=(goal.progress*100)+'%';if($('#scenario-clock'))$('#scenario-clock').textContent='Active time: '+formatTime(sim.time);
    for(const [i,unit] of sim.units.entries()){
      const btn=document.querySelector('[data-unit="'+i+'"]');btn.classList.toggle('selected',scene.group&&unit.hp>0||i===scene.selected);btn.disabled=unit.hp<=0;
      const health=$('#health-'+i);health.style.width=(unit.hp/unit.maxHp*100)+'%';health.classList.toggle('low',unit.hp/unit.maxHp<.35);const stamina=$('#stamina-'+i);stamina.style.width=(unit.stamina/unit.maxStamina*100)+'%';stamina.classList.toggle('low',unit.stamina<25);
      const followers=sim.escortedBy(unit);$('#unit-order-'+i).textContent=unit.hp<=0?'Incapacitated':sim.orderLabel(unit)+(followers.length?' · Escort '+followers.length:'')+' · '+Math.ceil(unit.hp)+'/'+unit.maxHp+' HP · '+Math.floor(unit.stamina)+' STA';btn.classList.toggle('detected',unit.detected);btn.classList.toggle('in-cover',unit.inCover);
    }
    for(const [kind,list] of [['enemy',sim.enemies],['civilian',sim.civilians]])for(const entity of list){
      const b=this.ensureContact(scene,kind,entity),status=contactStatus(sim,kind,entity);
      b.disabled=!status.targetable||!planning;b.className='contact '+kind+'-contact state-'+status.state+(status.visible?'':' out-of-sight');
      const escort=kind==='civilian'?sim.escortFor(entity):null;
      const label=kind==='civilian'&&entity.state==='lost'?'Lost':kind==='civilian'&&status.visible&&entity.atRisk?'HELD · AT RISK':kind==='civilian'&&status.visible&&entity.state!=='safe'?(entity.state==='evacuating'?(entity.waiting?'Needs escort':entity.regrouping?'Regrouping':'With '+(escort?.officer.name||'officer')):sim.activeGuard(entity)?'Held · under guard':sim.mission.hostageScene?'Released · awaiting escort':status.label):status.label;
      $('#'+kind+'-state-'+entity.id).textContent=label+(kind==='enemy'&&status.visible&&entity.state==='hostile'&&entity.brain?' · '+AI_LABELS[entity.brain.mode]+(sim.mission.hostageScene?' · Resolve '+entity.resolve+'/'+entity.maxResolve:''):'');
    }
    // Tegn kun minimap, mens det er åbent; HUD'et forbliver opdateret på alle faner.
    if(!$('#mission-menu').hidden&&this.hudTab==='map')this.drawMinimap(scene);
    const alert=$('#event-alert');
    alert.hidden=!sim.eventNotice.round;
    alert.textContent=sim.eventNotice.title+' · R'+sim.eventNotice.round;
    alert.title=sim.eventNotice.detail;
    $('#mini-name').textContent=scene.group?'All units ('+s.officers+')':u.officer.name;
    $('#mini-stats').textContent=Math.ceil(u.hp)+' HP · '+Math.floor(u.stamina)+' STA';
    const loc=roomAt(sim.layout,u);
    $('#field-location').textContent=(loc?loc.name:sim.layout.name||scene.mission.district)+(sim.mission.hostageScene?' · '+s.safe+'/'+s.civilians+' safe':'');
    $('#field-door').disabled=!planning||!sim.layout.doors?.length;
    $('#field-door').classList.toggle('active-command',scene.mode==='door');
    $('#door').disabled=!planning||!sim.layout.doors?.length;
    if(!$('#mission-menu').hidden&&this.hudTab==='map'){
      for(const [i,r] of (sim.layout.rooms||[]).entries()){const status=roomStatus(sim,r,isWalkable);$('#room-state-'+i).textContent=status.status+(status.seen?' · '+status.percent+'% walked':'');}
      for(const [i,d] of (sim.layout.doors||[]).entries()){
        const known=d.cells.some(p=>sim.fog.state(p.x,p.y)>0),visible=!sim.fogEnabled||d.cells.some(p=>sim.fog.state(p.x,p.y)===2);
        const open=visible?d.open:sim.fog.doors.get(d.id);
        const plan=sim.plans.get(u.id);
        $('#door-state-'+i).textContent=plan?.type==='door'&&plan.target.id===d.id?(plan.target.open?'Open queued':'Close queued'):open===undefined?'Unverified':(visible?'':'Last seen: ')+(open?'Open':'Closed');
        document.querySelector('[data-door="'+i+'"]').disabled=!planning||!known;
      }
    }
    $('#mini-order').textContent=scene.feedback&&Date.now()<scene.feedbackUntil?scene.feedback:sim.orderLabel(u)+' · '+(scene.mode==='auto'?'Move / auto':scene.mode);
    $('#prev-unit').disabled=$('#next-unit').disabled=s.officers<2;
    for(const mode of ['auto','engage','negotiate','arrest','door']){$('#'+mode).classList.toggle('active-command',scene.mode===mode);$('#'+mode).setAttribute('aria-pressed',String(scene.mode===mode))}
    const instruction=scene.mode==='door'?'Tap a door to plan opening or closing it.':scene.mode==='cover'?'Choose highlighted cover beside a physical object.':scene.mode==='negotiate'?(scene.mission.hostageScene?'Select a visible hostile suspect, or use Negotiate with bank for the spokesperson.':'Select a hostile suspect to negotiate from a distance.'):scene.mode==='arrest'?(scene.mission.hostageScene?'Select a visible suspect to attempt arrest. Forced arrest can cost Level Score when hostages are held.':'Select a suspect to demand surrender and arrest.'):scene.mode==='engage'?'Select a hostile suspect to engage.':'Tap terrain to move. Drag to pan; use Map to explore.';
    $('#group').classList.toggle('active-command',scene.group);$('#group').setAttribute('aria-pressed',String(scene.group));$('#instruction').textContent=(!planning?'Orders locked · '+(sim.phase==='player'?'Player acting':'Enemy acting')+' · ':'')+(scene.group?'All units':u.officer.name+' · '+(u.detected?'DETECTED':u.inCover?'IN COVER · HIDDEN':'HIDDEN'))+' · '+instruction;$('#cover').classList.toggle('active-command',scene.mode==='cover'||u.inCover);$('#sprint').disabled=!planning||!scene.group&&sim.escortedBy(u).length>0;$('#sprint').title=$('#sprint').disabled?'Escort pace: civilian follows selected officer':'Toggle sprint';$('#sprint').classList.toggle('active-command',u.sprint);$('#sprint').setAttribute('aria-pressed',String(u.sprint));$('#live-loadout').textContent=u.officer.gear.weapon.name+' · '+u.modifiers.weaponDamage+' HP/hit · '+Math.round(sim.effectiveAccuracy(u)*100)+'% ACC · '+Math.floor(u.stamina)+'/'+u.maxStamina+' STA · +'+experienceTotal(u.earnedXP)+' XP';$('#kit').hidden=!u.modifiers.medkit;$('#kit').disabled=!planning||u.kitUsed||u.hp>=u.maxHp||u.hp<=0;$('#kit').textContent=u.kitUsed?'Kit used':sim.supportPlans.get(u.id)==='kit'?'Kit queued · cancel':'Queue medical kit';
    const cooldown=Math.max(0,Math.ceil(u.skillAt-sim.time));$('#skill').textContent=u.officer.specialization.ability+(sim.supportPlans.get(u.id)==='skill'?' · queued':cooldown?' ('+cooldown+'s)':'');$('#skill').title=u.officer.specialization.description;$('#skill').disabled=!planning||!!cooldown||u.hp<=0||scene.finished;
    $('#radio-log').textContent=sim.log[0]||'';
  }
  /** Tegn kortoversigt med fog. */
  drawMinimap(scene){
    const canvas=$('#minimap'),c=canvas?.getContext('2d');if(!c)return;
    const sim=scene.sim,fog=sim.fog,n=sim.layout.size,t=canvas.width/n;
    c.fillStyle='#071117';c.fillRect(0,0,canvas.width,canvas.height);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const state=fog.state(x,y);if(!state)continue;
      const surface=surfaceAt(sim.layout,x,y);c.fillStyle=surface==='water'?(state===2?'#346e8e':'#254a5d'):isWalkable(x,y,sim.layout)?state===2?(surface==='grass'?'#59815a':surface==='mud'?'#887354':surface==='pier'?'#aa997a':'#627c7a'):'#2f4249':state===2?'#a1a99c':'#495458';c.fillRect(x*t,y*t,t+.25,t+.25)
    }
    c.strokeStyle='#7d9ca050';c.lineWidth=1;
    for(const k of [13,26,39]){c.beginPath();c.moveTo(k*t,0);c.lineTo(k*t,canvas.height);c.moveTo(0,k*t);c.lineTo(canvas.width,k*t);c.stroke()}
    c.fillStyle='#8caaa9';c.font='11px Arial';for(let x=0;x<3;x++)for(let y=0;y<3;y++)c.fillText(String.fromCharCode(65+x)+(y+1),x*13*t+4,y*13*t+12);
    const dot=(x,y,color,r=3)=>{c.fillStyle=color;c.beginPath();c.arc(x*t,y*t,r,0,Math.PI*2);c.fill()};
    dot(sim.layout.extract.x+.5,sim.layout.extract.y+.5,'#79ddc5',3);
    if(scene.mission.control)dot(scene.mission.control.x+.5,scene.mission.control.y+.5,'#efd178',3);
    for(const e of sim.enemies){const status=contactStatus(sim,'enemy',e);if(!status.position)continue;
      const {x,y}=status.position;if(status.state==='arrested'||status.state==='down'){
        c.strokeStyle=status.state==='arrested'?'#9ae6bd':'#a4b2b5';c.lineWidth=1.6;
        c.beginPath();if(status.state==='arrested'){c.moveTo(x*t-3,y*t);c.lineTo(x*t-1,y*t+2);c.lineTo(x*t+3,y*t-3)}else{c.moveTo(x*t-2,y*t-2);c.lineTo(x*t+2,y*t+2);c.moveTo(x*t+2,y*t-2);c.lineTo(x*t-2,y*t+2)}c.stroke()
      }else dot(x,y,status.state==='surrendered'?'#f9d887':'#ff9383')
    }
    for(const v of sim.civilians)if((sim.visibleToSquad(v)||v.state==='evacuating')&&v.state!=='safe')dot(v.x,v.y,'#f9d887');
    for(const u of sim.units)if(u.hp>0)dot(u.x,u.y,u===scene.activeUnit?'#e7ffad':'#87c9f0',u===scene.activeUnit?4:3);
    const camera=scene.cameras.main,w=scene.world;
    const point=(px,py)=>{const a=camera.getWorldPoint(px,py),x=(a.x-w.ox)/w.t,y=(a.y-w.oy)/(w.t*.48);return {x:(x+y)/2*t,y:(y-x)/2*t}};
    const corners=[point(0,0),point(camera.width,0),point(camera.width,camera.height),point(0,camera.height)];
    c.beginPath();corners.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();c.strokeStyle='#d9ec9d';c.lineWidth=1.5;c.stroke();
    $('#explored-count').textContent=fog.percent+'% explored';const sectors=fog.briefingSectors(sim);$('#map-intel').textContent=sectors.length?'Search sectors: '+sectors.join('  ·  '):'All briefing contacts located';
  }
  /** Registrér separat scenarieresultat og vis rapport. */
  finishScenario(scene){
    if(scene.rewarded)return;scene.rewarded=true;const careerResult=this.settleCareer(scene);const sim=scene.sim,won=sim.result==='success',score=scenarioScore(sim),record=sim.assisted?null:this.scenarioRecords.submit(scene.scenarioId,scene.difficulty,{outcome:sim.result,seconds:sim.time,score}),saved=sim.assisted?false:this.scenarioRecords.save();
    this.modal('<div class="kicker" '+(!won?'style="color:#f0a197"':'')+'>'+(won?'SCENARIO COMPLETE':'SCENARIO FAILED')+'</div><h2>'+scene.mission.name+'</h2><p>'+(won?scene.mission.outcome:sim.failureReason||'Scenario objectives were not achieved.')+'</p><div class="stats"><div class="stat"><span class="muted">Score</span><b>'+score+'</b></div><div class="stat"><span class="muted">Time</span><b>'+formatTime(sim.time)+'</b></div><div class="stat"><span class="muted">Active officers</span><b>'+sim.stats.officers+'/'+sim.units.length+'</b></div><div class="stat"><span class="muted">Civilians safe</span><b>'+sim.stats.safe+'/'+sim.stats.civilians+'</b></div></div><p>'+sim.stats.arrested+' arrests · '+sim.stats.neutralized+' neutralized · '+sim.quality.damage+' HP injury · '+sim.quality.quality+'% operation quality</p>'+(won&&record?'<div class="wallet"><span>Personal best</span><b>'+formatTime(record.bestTime)+' · '+record.bestScore+' pts</b></div>':'')+'<p>'+(sim.assisted?'Fog disabled during this operation: no standard scenario record.':saved?'Scenario record saved locally.':'Record retained for this session.')+' Your campaign story, equipment and credits are unchanged.</p>'+this.careerReport(careerResult)+'<button id="retry-scenario" class="primary">'+(won?'Play again':'Retry (−25)')+'</button><button id="scenario-selection" class="ghost">Scenario selection</button>');
    this.bind('retry-scenario',()=>this.deployScenario(scene.scenarioId,scene.difficulty,!won));this.bind('scenario-selection',()=>this.scenarioMenu())
  }
  /** Vis fejlet mission uden udbetaling af belønning. */
  failMission(scene){
    if(scene.scenarioId){this.finishScenario(scene);return}
    if(scene.rewarded)return;scene.rewarded=true;
    const result=this.settleCareer(scene);
    this.modal('<div class="kicker career-warning">MISSION FAILED</div><h2>Operation failed</h2><p>'+htmlText(scene.sim.failureReason||'Unit incapacitated.')+'</p>'+this.careerReport(result)+'<p>The campaign chapter is not completed.</p><button id="retry" class="primary">Retry (−25)</button><button id="return-hq" class="ghost">Headquarters</button>');
    this.bind('retry',()=>this.deploy(true,scene.difficulty));this.bind('return-hq',()=>this.hq());
  }
  pauseMission(scene){
    if(scene.finished)return;scene.paused=true;const scenario=!!scene.scenarioId;
    this.modal('<h2>Mission paused</h2><p>Leaving an active operation records a defeat and preserves its point deductions.</p><button class="primary" id="resume">Resume</button><button class="ghost" id="pause-settings">Settings</button><button class="ghost" id="leave">End operation</button>');
    this.bind('resume',()=>{scene.paused=false;this.closeModal()});this.bind('pause-settings',()=>this.showSettings(scene));
    this.bind('leave',()=>{
      this.modal('<h2>Abandon this operation?</h2><p>Your existing consequences remain recorded, and the mission failure costs 75 Level Score.</p><button class="primary" id="confirm-leave">End as defeat</button><button class="ghost" id="cancel-leave">Cancel</button>');
      this.bind('cancel-leave',()=>this.pauseMission(scene));
      this.bind('confirm-leave',()=>{scene.sim.result='failure';scene.sim.failureReason='Operation abandoned by player.';scene.finished=true;this.failMission(scene)});
    });
  }
  completeMission(scene){
    if(scene.scenarioId){this.finishScenario(scene);return}
    if(scene.rewarded)return;scene.rewarded=true;
    const result=this.settleCareer(scene),earned=missionReward(this.campaign.level,scene.sim.stats);
    this.campaign.promote(scene.sim.stats,scene.sim.actionExperience,scene.sim.missionService);
    this.campaign.setCareerLevel(this.career.careerLevel);
    const saved=SaveManager.save(this.campaign);
    this.modal('<div class="kicker">MISSION COMPLETE</div><h2>'+htmlText(scene.mission.name)+'</h2><p>'+htmlText(scene.mission.outcome)+'</p>'+this.careerReport(result)+'<div class="story-intel"><h3>'+(this.campaign.completed?'Campaign complete':'Next chapter · '+this.campaign.currentMission.name)+'</h3><p>'+(this.campaign.completed?'Operation Glass Harbor is concluded.':htmlText(storyContext(this.campaign.storyHistory,this.campaign.level).text))+'</p></div><p>'+scene.sim.stats.arrested+' arrests · '+scene.sim.stats.safe+' evacuated</p><div class="wallet"><span>Mission reward</span><b>+'+earned+' CR</b></div><h3 class="store-section">Individual experience</h3>'+scene.sim.units.map(u=>'<div class="debrief-xp"><b>'+htmlText(u.officer.name)+' · +'+(100+experienceTotal(u.earnedXP))+' XP</b><span>'+EXPERIENCE_TRACKS.filter(t=>u.earnedXP[t.id]>0).map(t=>t.name+' +'+u.earnedXP[t.id]).join(' · ')+'</span></div>').join('')+'<p>'+(saved?'Progress saved in this browser.':'Browser storage unavailable. Progress is kept for this session only.')+'</p><button class="primary" id="return-hq">Return to headquarters</button>');
    this.bind('return-hq',()=>this.hq());
  }

}
new GameController();
