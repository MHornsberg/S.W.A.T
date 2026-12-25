/** PHASER-SCENER: styring af canvas, input og grafiske figurer; kalder simulationens metoder. */
import {IsometricWorld,isWalkable,findPath} from './world.js';
import {drawDoors,hitDoor} from './door-art.js';
import {doorById} from './doors.js';
import {protectedContact,sampleArrival} from './operations.js';
import {preloadEnvironment,registerOperationTruck,TRUCK_KEY} from './environment-art.js';
import {vehiclePlacement,vehicleTransform,vehicleProfile} from './vehicle-art.js';
import {ENEMY_SIGHT} from './combat.js';
import {TurnMissionSimulation,TURN_RULES} from './turns.js';
import {contactStatus} from './fog.js';
import {characterPose,drawCharacter} from './actors.js';
import {hostagePose,drawProneHostage} from './hostage-art.js';
import {FRONT_KEY,BACK_KEY,registerCharacterFrames,spritePose} from './sprite-actors.js';
/** Phaser-scene der tegner introens verden og animation. */
export class IntroScene extends Phaser.Scene {
  /** Registrér scenens navn hos Phaser. */
  constructor(){super('Intro')}
  /** Indlæs det originale miljøatlas til den nye byvisualisering. */
  preload(){preloadEnvironment(this)}
  /** Opret verdens grafik, figurvisninger, input-events og HUD. */
  create(){this.world=new IsometricWorld(this,'menu');this.resize=()=>this.world.resize();this.scale.on('resize',this.resize);this.events.once('shutdown',()=>{this.scale.off('resize',this.resize);this.world.destroy()});this.cameras.main.fadeIn(900)}
  /** Phasers frame-loop: opdatér simulation og grafik samt HUD. */
  update(t){this.world?.animate(t,this.game.controller.settings.motion)}
}
/** Phaser-scene der kobler brugerens handlinger til missionens simulation. */
export class MissionScene extends Phaser.Scene {
  /** Registrér scenens navn hos Phaser. */
  constructor(){super('Mission')}
  /** Indlæs data og opret den turbaserede simulation. */
  init(data){this.campaign=data.campaign;this.attemptId=data.attemptId;this.dispatchStarted=!!data.dispatchStarted;this.controller=this.game.controller;this.difficulty=data.difficulty||'normal';this.scenarioId=data.scenarioId||null;this.sim=new TurnMissionSimulation(this.campaign,this.difficulty,this.scenarioId);this.mission=this.sim.mission;this.selected=0;this.group=false;this.mode='auto';this.finished=false;this.paused=false;this.rewarded=false;this.lastHud=0;this.lastVision=-1;this.showVision=this.controller.settings.vision;this.sim.setFogEnabled(this.controller.settings.fog);this.fogRevision=-1;this.drag=null;this.seenEvents=new WeakSet();this.animationTime=0}
  /** Indlæs de realistiske sprite-atlas én gang (lokale PNG-filer). */
  preload(){
    preloadEnvironment(this);
    if(!this.textures.exists(FRONT_KEY))this.load.image(FRONT_KEY,'./assets/characters-front.png');
    if(!this.textures.exists(BACK_KEY))this.load.image(BACK_KEY,'./assets/characters-back.png');
  }
  /** Opret verdens grafik, figurvisninger, input-events og HUD. */
  create(){
    registerCharacterFrames(this);
    this.world=new IsometricWorld(this,'mission',this.sim.layout);
    this.units=this.sim.units;this.enemies=this.sim.enemies;this.civilians=this.sim.civilians;
    this.entityView=e=>({entity:e,walked:e.strideDistance||0,sprite:this.add.image(0,0,this.textures.exists(FRONT_KEY)?FRONT_KEY:'__MISSING').setOrigin(.5,1).setVisible(false),graphic:this.add.graphics().setDepth(2200),label:this.add.text(0,0,'',{fontFamily:'Arial',fontSize:12,fontStyle:'bold',color:'#ffffff',stroke:'#0b141a',strokeThickness:3}).setOrigin(.5).setDepth(2400)});
    this.views=[...this.units.map(e=>({...this.entityView(e),type:'officer'})),...this.enemies.map(e=>({...this.entityView(e),type:'enemy'})),...this.civilians.map(e=>({...this.entityView(e),type:'civilian'}))];
    if(this.mission.hostageScene){
      const guard={...(this.sim.layout.bankGuard||{x:17.5,y:18.5}),id:100,facing:0,state:'injured'};
      this.bankGuardView={...this.entityView(guard),type:'guard'};this.views.push(this.bankGuardView);
      this.bankRobberRoutes=new Map(this.enemies.map(e=>{const start=this.sim.layout.entrances[0],end={x:Math.floor(e.x),y:Math.floor(e.y)};return [e.id,[{x:start.x+.5,y:start.y+.5},...findPath(start,end,this.sim.layout).map(p=>({x:p.x+.5,y:p.y+.5}))]]}));
    }

    this.doorGraphic=this.add.graphics().setDepth(1999);this.fogGraphic=this.add.graphics().setDepth(2005);this.visionGraphic=this.add.graphics().setDepth(2010);this.coverGraphic=this.add.graphics().setDepth(2070);this.controlGraphic=this.add.graphics().setDepth(2080);this.controlLabel=this.add.text(0,0,'',{fontFamily:'Arial',fontSize:12,fontStyle:'bold',color:'#ffffff',stroke:'#0b141a',strokeThickness:4}).setOrigin(.5).setDepth(2090).setVisible(!!this.mission.control);this.planGraphic=this.add.graphics().setDepth(2150);this.effects=this.add.graphics().setDepth(2600);this.particleViews=[];this.vehicleShadow=this.add.graphics().setDepth(2189);this.vehicleLights=this.add.graphics().setDepth(2191);this.extractGraphic=this.add.graphics().setDepth(2100);this.extractLabel=this.add.text(0,0,'EVAC',{fontFamily:'Arial',fontSize:12,fontStyle:'bold',color:'#e4ffe5',stroke:'#10271b',strokeThickness:4}).setOrigin(.5).setDepth(2101);
    this.resize=()=>{this.world.resize();this.lastVision=-1;this.fogRevision=-1;this.configureCamera();this.render()};this.scale.on('resize',this.resize);
    this.events.once('shutdown',()=>{this.scale.off('resize',this.resize);this.input.keyboard?.off('keydown',this.keyDown,this);this.world.destroy();this.controller.activeScene=null});
    this.configureCamera();this.cameras.main.setZoom(Math.min(this.controller.settings.cameraZoom,this.scale.width<640?.68:1.25));this.focusUnit();
    this.input.on('pointerdown',this.pointerDown,this);this.input.on('pointermove',this.pointerMove,this);this.input.on('pointerup',this.pointerUp,this);this.input.on('pointerupoutside',()=>{this.drag=null});this.input.on('wheel',(_pointer,_objects,_dx,dy)=>this.zoomBy(dy>0?-.15:.15));this.input.keyboard?.on('keydown',this.keyDown,this);
    this.cameraKeys=this.input.keyboard?.createCursorKeys();
    this.controller.activeScene=this;this.controller.missionHud(this);this.beginOperation();this.render();this.cameras.main.fadeIn(380)
  }
  /** Fælles ankomstsekvens. Simulationen er frosset; kun billederne animeres. */
  beginOperation(){
    registerOperationTruck(this);
    const b=this.sim.layout.response;
    this.parkedTruck=b?vehiclePlacement(this.sim.layout,b):{x:this.sim.layout.spawn.x-1,y:this.sim.layout.spawn.y,axis:'x',profile:vehicleProfile({kind:'response-truck',w:2,d:1})};
    this.deployPoint={x:this.parkedTruck.x,y:this.parkedTruck.y};
    if(this.textures.exists(TRUCK_KEY)){this.truck=this.add.image(0,0,TRUCK_KEY).setDepth(2190)}
    this.arrivalRoute=this.sim.layout.arrivalRoute?[...this.sim.layout.arrivalRoute.slice(0,-1),this.deployPoint]:[this.deployPoint];
    // Vælg et gangbart punkt ved bilen. Alle fem har forskudt visuel afgang,
    // og går via gangbare kortfelter til deres oprindelige startposition.
    const candidates=[{x:Math.floor(this.deployPoint.x)-1,y:Math.floor(this.deployPoint.y)+1},{x:Math.floor(this.deployPoint.x),y:Math.floor(this.deployPoint.y)+1},{x:Math.floor(this.deployPoint.x)-1,y:Math.floor(this.deployPoint.y)}];
    this.disembark=candidates.find(p=>isWalkable(p.x,p.y,this.sim.layout))||this.sim.layout.spawn;
    this.disembarkRoutes=this.units.map(u=>{
      const target={x:Math.floor(u.x),y:Math.floor(u.y)};
      const cells=findPath(this.disembark,target,this.sim.layout);
      return [{x:this.disembark.x+.5,y:this.disembark.y+.5},...cells.map(p=>({x:p.x+.5,y:p.y+.5}))];
    });
    this.openingIndex=0;this.openingElapsed=0;this.openingActive=true;
    const overlay=document.createElement('section');overlay.className='operation-opening';overlay.setAttribute('aria-label','Operation introduction');
    overlay.innerHTML='<div class="opening-progress"></div><h2></h2><p></p><small class="dispatch-status" role="status" hidden></small><div class="opening-actions"><button class="ghost">Skip intro</button><button class="ghost dispatch-replay" hidden>Replay voice</button><button class="primary">Continue</button></div>';
    this.controller.root.append(overlay);this.openingOverlay=overlay;this.controller.root.querySelector('#tactical-hud')?.setAttribute('inert','');this.controller.root.querySelector('#tactical-hud')?.classList.add('intro-hud');
    overlay.querySelector('.ghost').onclick=()=>this.finishOperation();
    if(this.mission.hostageScene)overlay.querySelector('.ghost').hidden=true;
    overlay.querySelector('.primary').onclick=()=>this.advanceOperation();
    overlay.querySelector('.dispatch-replay').onclick=()=>{
      const step=this.sim.opening[this.openingIndex];
      if(!step||(!step.voice&&step.phase!=='bank-dispatch'))return;
      this.openingElapsed=0;
      if(step.phase==='bank-dispatch')this.controller.audio.playDispatch();
      else this.controller.audio.playOpeningVoice(step.voice);
      this.updateDispatchStatus();
    };
    this.showOpeningStep();
  }
  showOpeningStep(){
    const step=this.sim.opening[this.openingIndex];if(!step)return this.finishOperation();
    this.openingOverlay.querySelector('h2').textContent=step.title;
    this.openingOverlay.querySelector('p').textContent=step.text;
    this.openingOverlay.querySelector('.opening-progress').style.width=((this.openingIndex+1)/this.sim.opening.length*100)+'%';
    const bankStage=step.phase.startsWith('bank-');
    if(this.mission.hostageScene){const button=this.openingOverlay.querySelector('.primary');button.disabled=step.phase!=='ready';button.textContent=step.phase==='ready'?'Continue':'Scene playing…';}
    const voiced=step.phase==='bank-dispatch'||!!step.voice;
    this.openingOverlay.querySelector('.dispatch-replay').hidden=!voiced;
    this.openingOverlay.querySelector('.dispatch-status').hidden=!voiced;
    if(step.phase==='bank-incident')this.controller.audio.play('combat');
    if(step.phase==='bank-dispatch'){
      // Direkte scene-start kan forekomme uden Deploy-knappen.
      // Ved almindelig start er optagelsen allerede i gang.
      if(!this.dispatchStarted){
        this.dispatchStarted=true;
        this.controller.audio.playDispatch();
      }
      this.updateDispatchStatus();
    }else if(step.voice){
      this.controller.audio.playOpeningVoice(step.voice);
      this.updateDispatchStatus();
    }
    if(step.phase==='briefing'||bankStage){
      if(this.mission.hostageScene){
        const c=this.cameras.main,a=this.sim.layout.incident;
        this.previousZoom??=c.zoom;
        // Hele bankens grundplan med plads til briefingen under billedet.
        const h=Math.max(200,this.scale.height-(this.openingOverlay?.offsetHeight||220)-24);
        const zoom=Math.min(c.zoom,(this.scale.width-24)/((a.w+a.d)*this.world.t+45),h/((a.w+a.d)*this.world.t*.48+75));
        c.setZoom(Math.max(.18,zoom));this.focusIncident();
        c.scrollY+=(this.openingOverlay?.offsetHeight||220)/2/c.zoom;
      }else this.focusIncident();
    }
    else {if(this.previousZoom){this.cameras.main.setZoom(this.previousZoom);this.previousZoom=null;}this.centerMap((this.deployPoint.x+this.sim.layout.spawn.x)/2,(this.deployPoint.y+this.sim.layout.spawn.y)/2);}
  }
  /** Radiostatus: en afvist afspilning må ikke forsvinde som en tavs intro. */
  updateDispatchStatus(){
    const status=this.controller.audio.dispatchStatus;
    const messages={
      idle:'Voice playback has not started. Select Replay voice.',
      loading:'Loading recording…',
      playing:'Voice playing…',
      complete:'Recording finished.',
      muted:'Voice audio disabled in Settings.',
      blocked:'Browser blocked playback. Select Replay voice.',
      unavailable:'Recording could not be played. Select Replay voice.',
      missing:'No matching voice recording. Read the text or replace the MP3.'
    };
    const label=this.openingOverlay.querySelector('.dispatch-status');
    if(label.textContent!==messages[status])label.textContent=messages[status]||messages.idle;

    const failed=['idle','muted','blocked','unavailable','missing'].includes(status);
    const button=this.openingOverlay.querySelector('.primary');
    button.disabled=!failed;
    button.textContent=failed?'Continue without audio':'Scene playing…';
  }
  advanceOperation(){
    const previous=this.sim.opening[this.openingIndex];
    if(previous?.phase==='bank-dispatch'||previous?.voice)this.controller.audio.stopSpeech();
    this.openingIndex++;this.openingElapsed=0;this.showOpeningStep();
  }
  finishOperation(){if(!this.openingActive)return;this.openingActive=false;this.controller.audio?.stopSpeech?.();this.controller.startCareerAttempt(this);if(this.previousZoom){this.cameras.main.setZoom(this.previousZoom);this.previousZoom=null;}this.openingOverlay?.remove();this.controller.root.querySelector('#tactical-hud')?.removeAttribute('inert');this.controller.root.querySelector('#tactical-hud')?.classList.remove('intro-hud');this.fogRevision=-1;this.focusUnit();this.controller.updateMission(this);this.render();
    if(this.mission?.hostageScene)this.controller.openBankDialogue?.(this);
  }
  animateOperation(dt){
    if(!this.openingActive)return;
    this.openingElapsed+=dt;
    const step=this.sim.opening[this.openingIndex];
    if(step.phase==='bank-dispatch'||step.voice){
      const audio=this.controller.audio;
      // Afvent MP3-afslutning. Ved fejl kan spilleren prøve igen eller gå videre.
      if(this.openingElapsed>=25&&['loading','playing'].includes(audio.dispatchStatus)){
        audio.stopSpeech();
        audio.dispatchStatus='unavailable';
      }
      this.updateDispatchStatus();
      if(audio.dispatchStatus==='complete'&&this.openingElapsed>=step.duration)this.advanceOperation();
    }else if(!(this.mission.hostageScene&&step.phase==='ready')&&this.openingElapsed>=step.duration){
      this.advanceOperation();
    }
    if(!this.openingActive)return;
    this.render();
  }
  renderArrival(){
    const b=this.deployPoint;if(!b)return;
    const active=this.openingActive,phase=active?this.sim.opening[this.openingIndex]?.phase:'ready';
    const arrival=phase==='arrival',progress=arrival?Math.min(1,this.openingElapsed/1.5):1;
    const q=sampleArrival(this.arrivalRoute,progress),pos=this.world.project(q.x,q.y);
    // Hjulenes kontaktpunkter kalibreres til samme grundplan som parkering.
    const flip=progress===1?this.parkedTruck.axis==='y':Math.abs(Math.sin(q.facing))>Math.abs(Math.cos(q.facing));
    const show=!active||!(phase==='briefing'||phase?.startsWith('bank-')),profile=this.parkedTruck.profile,lights=this.vehicleLights,shadow=this.vehicleShadow;
    lights.clear();shadow.clear();
    if(this.truck){
      const texture=this.textures.get(TRUCK_KEY).getSourceImage(),crop=texture.vehicleCrop||{x:0,y:0};
      const a=vehicleTransform(profile,this.world.t,crop);
      // Phaser flipX mirrors around the origin: explicitly mirror the anchor as well.
      this.truck.setVisible(show).setPosition(pos.x,pos.y).setOrigin(flip?1-a.ax/texture.width:a.ax/texture.width,a.ay/texture.height).setFlipX(flip).setScale(a.sx,a.sy);
      if(show){
        const w=flip?profile.width:profile.length,d=flip?profile.length:profile.width;
        const corners=this.world.quad(q.x-w/2,q.y-d/2,w,d);
        shadow.fillStyle(0x0b1214,.38).fillPoints(corners,true);
      }
      if(show&&this.controller.settings.motion&&this.controller.settings.effects){
        const on=Math.floor(this.animationTime*5)%2,sign=flip?-1:1;
        const head={x:pos.x+sign*(profile.light[0]-crop.x-a.ax)*a.sx,y:pos.y+(profile.light[1]-crop.y-a.ay)*a.sy};
        const colors=[0x4ea0ff,0xff6660];
        for(let j=0;j<2;j++){const x=head.x+(j-.5)*8*sign,y=head.y-1;const opacity=j===on?1:.32;
          lights.fillStyle(colors[j],opacity*.13).fillCircle(x,y,10);
          lights.fillStyle(colors[j],opacity*.8).fillCircle(x,y,2.5);
        }
      }
    }
    this.fogGraphic.setVisible(!(active&&this.mission.hostageScene&&(phase==='briefing'||phase?.startsWith('bank-'))));
    if(active)for(const v of this.views)if(v.type==='officer'){
      const i=this.units.indexOf(v.entity),delay=1.65+i*.65,route=this.disembarkRoutes[i];
      if(phase==='briefing'||phase?.startsWith('bank-')||arrival&&this.openingElapsed<delay){v.sprite.setVisible(false);v.graphic.setVisible(false);v.label.setVisible(false);continue;}
      // Ingen fem sprites på samme position: vis en efter en, langs hvert sit kortforløb.
      const u=v.entity,planned=route.length>1?Math.max(.9,Math.min(2.0,(route.length-1)*.43)):0.1;
      const p=arrival?Math.max(0,Math.min(1,(this.openingElapsed-delay)/planned)):1;
      const frame=sampleArrival(route,p);
      const orig={x:u.x,y:u.y,strideDistance:u.strideDistance,facing:u.facing};
      u.x=frame.x;u.y=frame.y;u.facing=frame.facing;u.strideDistance=p*(route.length-1);this.renderActor(v);v.graphic.setVisible(false);v.label.setVisible(false);Object.assign(u,orig);
    }
  }

  /** Begræns kameraet til bykortets størrelse. */
  configureCamera(){const camera=this.cameras.main,w=this.world;camera.setBounds(0,0,w.ox*2,w.oy+w.size*2*w.t*.48+180)}
  /** Kameraets centrum kan ikke trækkes ud i dekorative, ikke-spilbare kvarterer. */
  constrainCamera(){
    const c=this.cameras.main,w=this.world,px=c.scrollX+c.width/2,py=c.scrollY+c.height/2;
    const a=(px-w.ox)/w.t,b=(py-w.oy)/(w.t*.48);
    const x=(a+b)/2,y=(b-a)/2;
    const cx=Math.max(.5,Math.min(w.size-.5,x)),cy=Math.max(.5,Math.min(w.size-.5,y));
    if(cx!==x||cy!==y){const p=w.project(cx,cy);c.centerOn(p.x,p.y)}
  }
  /** Flyt kameraet til en verdensposition. */
  centerMap(x,y){const p=this.world.project(Math.max(0,Math.min(this.world.size,x)),Math.max(0,Math.min(this.world.size,y)));this.cameras.main.centerOn(p.x,p.y)}
  /** Se den kendte indsatslokation uden at afsløre skjulte kontakters positioner. */
  focusIncident(){const a=this.sim.layout.incident||this.sim.mission.control||this.sim.layout.survey||{x:this.world.size*.5,y:this.world.size*.5};this.centerMap(a.x+(a.w||0)/2,a.y+(a.d||0)/2);}
  /** Centrér den aktuelt valgte betjent. */
  focusUnit(){if(this.activeUnit)this.centerMap(this.activeUnit.x,this.activeUnit.y)}
  /** Justér kameraets zoom inden for min/max. */
  zoomBy(delta){if(this.paused||this.finished)return;const camera=this.cameras.main;camera.setZoom(Phaser.Math.Clamp(camera.zoom+delta,.48,1.8))}
  /** Styr hvilke figurer grafiklaget må vise under fog. */
  actorVisible(v){
    const phase=this.openingActive?this.sim.opening[this.openingIndex]?.phase:null;
    if(phase==='bank-dispatch')return false;
    if(v.type==='guard')return !!(phase?.startsWith('bank-')||this.sim.visibleToSquad(v.entity));
    if(this.mission.hostageScene&&phase?.startsWith('bank-'))return v.type!=='officer'&&!(v.type==='enemy'&&phase==='bank-normal');
    if(this.openingActive&&this.sim.opening[this.openingIndex]?.phase==='briefing')return v.type!=='officer'&&(this.mission.hostageScene||!this.sim.fogEnabled||this.sim.visibleToSquad(v.entity));return v.type==='officer'||(v.type==='civilian'&&v.entity.state==='evacuating')||this.sim.visibleToSquad(v.entity)||(v.type==='enemy'&&contactStatus(this.sim,'enemy',v.entity).resolved)}
  /** Returnér valgt betjent. */
  get activeUnit(){return this.units[this.selected]}
  /** Vælg en aktiv betjent og afslut gruppemarkering. */
  select(i){if(this.paused||this.finished||!this.units[i]||this.units[i].hp<=0)return;this.selected=i;this.group=false;this.lastVision=-1;if(this.controller.settings.autoFocus)this.focusUnit();this.controller.updateMission(this)}
  /** Skift mellem individuel betjent og gruppe. */
  toggleGroup(){if(this.paused||this.finished)return;this.group=!this.group;this.controller.updateMission(this)}
  /** Skift den valgte handlingsknap. */
  setMode(mode){if(this.paused||this.finished)return;this.mode=mode;this.controller.updateMission(this)}
  /** Planlægger spillerens ordre. Selve udførelsen håndteres i turns.js. */
  command(type,target){if(this.openingActive||this.paused||this.finished||!this.sim.planning)return;
    if(this.mission.hostageScene&&type==='negotiate') {
      this.controller.openBankDialogue(this,target);return;
    }
    if(this.mission.hostageScene&&type==='rescue') {
      const civilian=this.civilians.find(c=>c.id===target);
      const guard=civilian&&this.sim.activeGuard(civilian);
      if(guard) {
        if(this.sim.dialogueContact(guard.id))this.controller.openBankDialogue(this,guard.id);
        else {this.feedback='Locate the guard or negotiate with the bank first.';this.feedbackUntil=Date.now()+5500;this.controller.updateMission(this)}
        return;
      }
    }
    const accepted=this.group?this.sim.groupOrder(type,target,true):this.sim.order(this.activeUnit.id,type,target,true);this.feedback=accepted?'':this.sim.log[0];this.feedbackUntil=Date.now()+5500;this.controller.updateMission(this)}
  /** Klik på døren planlægger en individuel ordre – ingen dublering af gruppens handling. */
  targetDoor(id){
    if(this.openingActive||this.paused||this.finished||!this.sim.planning)return false;
    const d=doorById(this.sim.layout,id);if(!d)return false;
    const visible=!this.sim.fogEnabled||d.cells.some(p=>this.sim.fog.state(p.x,p.y)===2);
    const actual=visible?d.open:this.sim.fog.doors.get(id)??d.initialOpen;
    const old=this.sim.plans.get(this.activeUnit.id);
    const desired=old?.type==='door'&&old.target.id===id?!old.target.open:!actual;
    this.group=false;const ok=this.sim.order(this.activeUnit.id,'door',{id,open:desired},true);this.controller.updateMission(this);return ok;
  }
  /** Bekræft de planlagte ordrer og start turen. */
  executeTurn(){
    if(this.openingActive||this.paused||this.finished)return;
    const before=this.sim.dialogueHistory?.length||0;
    if(this.sim.commitTurn()){
      this.feedback='';this.controller.toggleMissionMenu(false);this.controller.updateMission(this);
      if((this.sim.dialogueHistory?.length||0)>before)this.controller.presentBankDialogue(this,this.sim.dialogueHistory.at(-1));
    }
  }
  /** Oversæt valg af kontakt til en passende ordre. */
  target(kind,id){
    if(kind==='enemy'){const e=this.enemies.find(e=>e.id===id);if(!e||!this.sim.visibleToSquad(e))return;const type=this.mission.hostageScene&&e.state==='hostile'&&this.mode==='auto'?'negotiate':e.state==='surrendered'||this.mode==='arrest'||(this.mode==='auto'&&(this.mission.priorityId===e.id||protectedContact(this.sim,e)))?'arrest':this.mode==='negotiate'?'negotiate':'engage';this.command(type,id)}
    else if(kind==='civilian'){const c=this.civilians.find(c=>c.id===id);if(c&&(this.sim.visibleToSquad(c)||c.state==='evacuating'))this.command('rescue',id)}
  }
  /** Anvend indstillinger under en pauset mission uden at genstarte den. */
  applySettings(key){
    const settings=this.controller.settings;
    if(key==='fog')this.sim.setFogEnabled(settings.fog);
    if(key==='vision'){this.showVision=settings.vision;this.lastVision=-1}
    if(key==='cameraZoom')this.cameras.main.setZoom(settings.cameraZoom);
    this.render();this.controller.updateMission(this);
  }
  /** Skift sprint for valgt betjent eller gruppe. */
  toggleSprint(){if(this.paused||this.finished)return;const next=!this.activeUnit.sprint;if(this.group){for(const u of this.units)this.sim.setSprint(u.id,next)}else this.sim.setSprint(this.activeUnit.id,next);this.controller.updateMission(this)}
  /** Slå grafisk synsfelt til/fra. */
  toggleVision(){this.showVision=!this.showVision;this.lastVision=-1;this.renderVision();this.controller.updateMission(this)}
  /** Planlæg medkit og giv UI feedback. */
  useKit(){if(!this.paused&&!this.finished&&this.sim.useKit(this.activeUnit.id)){this.controller.audio.play('success');this.controller.updateMission(this)}}
  /** Planlæg specialevne og giv UI feedback. */
  useSkill(){if(!this.paused&&!this.finished&&this.sim.skill(this.activeUnit.id)){this.controller.audio.play('success');this.controller.updateMission(this)}}
  /** Oversæt tastaturgenveje til spilhandlinger. */
  keyDown(e){
    if(this.openingActive){
      if(e.key==='Escape'){
        const phase=this.sim.opening[this.openingIndex]?.phase;
        if(!this.mission.hostageScene||phase==='ready')this.finishOperation();
      }
      return;
    }if(this.finished||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName))return;const key=e.key.toLowerCase();if(key==='r'){this.focusUnit();return}if(key==='i'){this.focusIncident();return}if(key==='+'||key==='='){this.zoomBy(.15);return}if(key==='-'){this.zoomBy(-.15);return}if(key==='escape'){if(!this.paused){const menu=document.querySelector('#mission-menu');if(menu&&!menu.hidden)this.controller.toggleMissionMenu(false);else this.controller.pauseMission(this)}return}if(this.paused)return;if(key==='t'){this.executeTurn();return}if(/^[1-9]$/.test(key))this.select(Number(key)-1);if(key==='a')this.setMode('engage');if(key==='q')this.setMode('arrest');if(key==='n')this.setMode('negotiate');if(key==='f')this.toggleSprint();if(key==='m'&&!e.repeat)this.controller.toggleMissionMenu();if(key==='x')this.setMode('auto');if(key==='h')this.command('hold');if(key==='g')this.toggleGroup();if(key==='c')this.setMode('cover');if(key==='d')this.setMode('door');if(key==='v')this.toggleVision();if(key==='k')this.useKit();if(key===' '){e.preventDefault();this.useSkill()}}
  /** Start registrering af tryk/træk på kortet. */
  pointerDown(pointer){if(this.openingActive||this.paused||this.finished)return;this.drag={id:pointer.id,x:pointer.x,y:pointer.y,lastX:pointer.x,lastY:pointer.y,moved:false}}
  /** Panorér kameraet ved træk. */
  pointerMove(pointer){const d=this.drag;if(!d||d.id!==pointer.id||!pointer.isDown)return;
    if(Math.hypot(pointer.x-d.x,pointer.y-d.y)>7)d.moved=true;
    if(d.moved){const c=this.cameras.main;c.scrollX-=(pointer.x-d.lastX)/c.zoom;c.scrollY-=(pointer.y-d.lastY)/c.zoom;this.constrainCamera()}
    d.lastX=pointer.x;d.lastY=pointer.y
  }
  /** Afslut træk eller fortolk klik som valg/ordre. */
  pointerUp(pointer){
    const d=this.drag;this.drag=null;if(!d||d.id!==pointer.id||d.moved||this.paused||this.finished)return;
    const point=this.cameras.main.getWorldPoint(pointer.x,pointer.y),px=point.x,py=point.y;
    if(this.mode==='door'){const door=hitDoor(this,px,py);if(door)this.targetDoor(door.id);return}
    const hits=this.views.filter(v=>this.actorVisible(v)&&(v.type==='officer'?v.entity.hp>0:v.type==='enemy'?v.entity.state==='hostile'||v.entity.state==='surrendered':(v.entity.state==='hostage'||v.entity.state==='evacuating'))).map(v=>{const p=this.world.project(v.entity.x,v.entity.y);const scale=Math.max(.70,Math.min(1.25,this.world.t/39)),prone=v.type==='civilian'&&this.mission.hostageScene&&hostagePose(v.entity.id,this.sim.hostageStatus(v.entity))==='prone';return {v,d:Math.hypot((px-p.x)/(.8*scale),(py-p.y+(prone?0:24)*scale)/scale)}}).filter(v=>v.d<30).sort((a,b)=>a.d-b.d);
    if(hits.length){const v=hits[0].v;if(v.type==='officer')this.select(this.units.indexOf(v.entity));else this.target(v.type,v.entity.id);return}
    const door=this.mode==='auto'?hitDoor(this,px,py):null;if(door){this.targetDoor(door.id);return}
    const cell=this.world.unproject(px,py);if(isWalkable(cell.x,cell.y,this.sim.layout)){const cover=this.sim.fog.state(cell.x,cell.y)>0&&this.sim.layout.coverCells.some(c=>c.x===cell.x&&c.y===cell.y);this.command(this.mode==='cover'&&cover?'cover':'move',cell)}else if(this.mode==='cover'){const c=this.sim.layout.coverCells.filter(c=>this.sim.fog.state(c.x,c.y)>0&&c.sources.some(b=>cell.x>=b.x&&cell.x<b.x+b.w&&cell.y>=b.y&&cell.y<b.y+b.d)).sort((a,b)=>Math.hypot(a.x-this.activeUnit.x,a.y-this.activeUnit.y)-Math.hypot(b.x-this.activeUnit.x,b.y-this.activeUnit.y))[0];if(c)this.command('cover',c)}
  }
  /** Vis den aktuelle evakueringszone, også når den flyttes. */
  renderExtraction(){
    const {x,y}=this.sim.layout.extract,points=this.world.quad(x,y,1,1),g=this.extractGraphic,p=this.world.project(x+.5,y+.5);
    g.clear().fillStyle(0x5aded0,.22).fillPoints(points,true).lineStyle(2,0x83ead7,1).strokePoints(points,true);
    g.lineStyle(2,0xa9ffe9,.9).lineBetween(p.x-5,p.y-2,p.x+5,p.y+2);
    g.lineBetween(p.x-5,p.y+2,p.x+5,p.y-2);this.extractLabel.setPosition(p.x,p.y+Math.max(17,this.world.t*.43))
  }
  /** Begræns tegning af synslinjer til kendte felter. */
  knownRay(origin,end){const dx=end.x-origin.x,dy=end.y-origin.y,length=Math.hypot(dx,dy);for(let r=.15;r<length;r+=.15){const x=origin.x+dx*r/length,y=origin.y+dy*r/length;if(!this.sim.fog.state(Math.floor(x),Math.floor(y)))return {x,y}}return end}
  /** Tegn synsfelter og linjer. */
  renderVision(){
    this.lastVision=this.sim.time;const g=this.visionGraphic;g.clear();if(!this.showVision)return;
    const u=this.activeUnit;if(!u||u.hp<=0)return;
    // Blue polygon is the selected officer's radius; red cones show exactly the
    // selected officer's detection distance (including equipped camouflage).
    const officer=[];for(let j=0;j<48;j++){const a=j*Math.PI*2/48,p=this.sim.sightRay(u,a,this.sim.officerSight(u));officer.push(this.world.project(p.x,p.y))}
    g.fillStyle(0x74c9ee,.045).fillPoints(officer,true);g.lineStyle(1,0x82c9ec,.35).strokePoints(officer,true);
    for(const e of this.enemies){if(e.state!=='hostile'||e.stunUntil>this.sim.time||!this.sim.visibleToSquad(e))continue;
      const p=this.world.project(e.x,e.y),points=[p],range=this.sim.sightRange(e,u);
      for(let j=0;j<=22;j++){const angle=e.facing-ENEMY_SIGHT.halfAngle+j*2*ENEMY_SIGHT.halfAngle/22,q=this.knownRay(e,this.sim.sightRay(e,angle,range,u.inCover?this.sim.coverAt(u):null));points.push(this.world.project(q.x,q.y))}
      g.fillStyle(0xf17c64,e.tracking?.22:.105).fillPoints(points,true);g.lineStyle(1,e.tracking?0xff9f84:0xda8274,e.tracking?.85:.40).strokePoints(points,true);
      // The short close-range awareness zone is independent of facing.
      const close=[];for(let j=0;j<16;j++){const q=this.knownRay(e,this.sim.sightRay(e,j*Math.PI*2/16,ENEMY_SIGHT.closeRange));close.push(this.world.project(q.x,q.y))}g.lineStyle(1,0xf4a487,.26).strokePoints(close,true)
    }
  }
  /** Vis cover-felter på kortet. */
  renderCover(){
    const g=this.coverGraphic;g.clear();
    for(const c of this.sim.layout.coverCells){if(!this.sim.fog.state(c.x,c.y)||this.openingActive||this.mode!=='cover'&&!this.units.some(u=>u.inCover&&this.sim.coverAt(u)?.x===c.x&&this.sim.coverAt(u)?.y===c.y))continue;const taken=this.units.some(u=>u.inCover&&u.hp>0&&this.sim.coverAt(u)?.x===c.x&&this.sim.coverAt(u)?.y===c.y),pts=this.world.quad(c.x,c.y,1,1),p=this.world.project(c.x+.62,c.y+.5);
      g.fillStyle(taken?0x9de7b7:0x79bad8,taken?.19:.075).fillPoints(pts,true);g.lineStyle(1.3,taken?0xb5f0bb:0x85bdd3,taken?.95:.53).strokePoints(pts,true);
      const r=Math.max(4,this.world.t*.11);g.fillStyle(taken?0xb5f0bb:0x85bdd3,.9).fillPoints([{x:p.x-r,y:p.y-r},{x:p.x+r,y:p.y-r},{x:p.x+r,y:p.y+r*.2},{x:p.x,y:p.y+r},{x:p.x-r,y:p.y+r*.2}],true)
    }
  }
  /** Tegn scenariets aktuelle kontrolzone. */
  renderControl(){
    const g=this.controlGraphic;g.clear();const control=this.mission.control;if(!control)return;
    const center={x:control.x+.5,y:control.y+.5},p=this.world.project(center.x,center.y),points=[];
    for(let i=0;i<36;i++){const a=i/36*Math.PI*2;points.push(this.world.project(center.x+Math.cos(a)*control.radius,center.y+Math.sin(a)*control.radius))}
    const color=this.sim.controlState==='contested'?0xf58e80:this.sim.controlState==='holding'?0xa4e4ae:0xf0cd75;
    g.fillStyle(color,.17).fillPoints(points,true).lineStyle(2,color,.9).strokePoints(points,true);
    const progress=this.sim.controlRounds/TURN_RULES.controlRounds,arc=[];for(let i=0;i<=Math.floor(36*progress);i++){const a=i/36*Math.PI*2;arc.push(this.world.project(center.x+Math.cos(a)*control.radius,center.y+Math.sin(a)*control.radius))}
    if(arc.length>1)g.lineStyle(4,0xbdf4a9,1).strokePoints(arc,false);
    this.controlLabel.setPosition(p.x,p.y).setText('HOLD '+this.sim.controlRounds+' / '+TURN_RULES.controlRounds+' ROUNDS').setColor('#eef7df')
  }
  /** Opdatér én figurs position, synlighed, statusmarkør og udseende. */
  renderActor(v){
    const e=v.entity,g=v.graphic,status=v.type==='enemy'?contactStatus(this.sim,'enemy',e):null,visible=this.actorVisible(v);g.setVisible(visible);v.sprite.setVisible(false);v.label.setVisible(visible);if(!visible){v.walked=e.strideDistance||0;return;}let position=status?.position||e;
    const openingPhase=this.openingActive?this.sim.opening[this.openingIndex]?.phase:null;
    if(v.type==='enemy'&&openingPhase==='bank-robbery'){
      const route=this.bankRobberRoutes?.get(e.id);const progress=Math.max(0,Math.min(1,(this.openingElapsed-(e.id-1)*.12)/3.7));
      if(progress===0){g.setVisible(false);v.label.setVisible(false);return;}
      if(route?.length>1)position=sampleArrival(route,progress);
    }
    const p=this.world.project(position.x,position.y),s=Math.max(.70,Math.min(1.25,this.world.t/39)),isOfficer=v.type==='officer',enemy=v.type==='enemy';
    const selected=isOfficer&&(this.group&&e.hp>0||e===this.activeUnit),down=isOfficer?e.hp<=0:enemy&&e.state==='down',arrested=enemy&&e.state==='arrested',safe=v.type==='civilian'&&e.state==='safe',surrender=enemy&&e.state==='surrendered';
    g.setPosition(p.x,p.y).setScale(s,s).setDepth(2200+p.y*.1).clear();v.label.setPosition(p.x,p.y+11*s).setVisible(!safe&&!this.openingActive&&this.controller.settings.labels);
    if(safe){v.label.setVisible(false);return}
    if(v.type==='guard'){
      const falling=openingPhase==='bank-incident',standing=['bank-normal','bank-robbery'].includes(openingPhase)||(falling&&this.openingElapsed<.45);
      if(standing){const sprite=v.sprite,pose=spritePose({type:'officer',id:1,facing:0});sprite.setTexture(pose.key,pose.frame).setVisible(true).setOrigin(.5,1).setPosition(p.x,p.y).setScale(s*49/309).setTint(0x9ca9aa).setRotation(falling?Math.min(1,this.openingElapsed/.45)*1.3:0).setDepth(2201+p.y*.1);}
      else drawProneHostage(g,1,0,true);
      v.label.setText(standing?'BANK GUARD':'GUARD · INJURED').setColor('#dceefc').setVisible(true);return;
    }
    if(v.type==='civilian'&&e.state==='lost'){
      drawProneHostage(g,e.id,0);v.label.setText('C'+e.id+' · LOST').setColor('#f2a0a0').setVisible(true);return;
    }

    const color=isOfficer?e.officer.gear.uniform.color:enemy?(arrested?0x748c83:surrender?0xe9ba62:0xc35f58):0xe9c16d;
    const outline=isOfficer?(selected?0xd9ec9d:0x91bcd5):enemy?(arrested?0x74a998:surrender?0xffd77e:0xf38b80):0xf8cf72;
    const walked=e.strideDistance||0,moving=walked-v.walked>0.00001;v.walked=walked;
    g.fillStyle(0x040a0f,.7).fillEllipse(3,3,26,10);g.lineStyle(selected?2.5:1.6,outline,.94).strokeEllipse(0,1,25,11);
    // Sprite-animation følger faktisk afstand og retning, også under sprint.
    const action=this.sim.events.some(ev=>ev.type==='shot'&&ev.from&&Math.hypot(ev.from.x-e.x,ev.from.y-e.y)<.2);
    let posture=v.type==='civilian'&&this.mission.hostageScene?hostagePose(e.id,this.sim.hostageStatus(e)):'standing';
    if(v.type==='civilian'&&['bank-normal','bank-robbery','bank-incident'].includes(openingPhase))posture='standing';
    if(v.type==='civilian'&&openingPhase==='bank-hostages'&&this.openingElapsed<.3+(e.id%5)*.24)posture='kneeling';
    if(posture==='prone'){
      g.clear();drawProneHostage(g,e.id,this.animationTime);if(e.atRisk)g.lineStyle(2,0xf16d65,1).strokeEllipse(0,0,45,24);
      v.label.setPosition(p.x,p.y+15*s).setVisible(this.openingActive&&this.mission.hostageScene||this.controller.settings.labels).setText(this.openingActive?'C'+e.id:'C'+e.id+(e.atRisk?' · AT RISK':' · HELD')).setColor('#ffdf9a').setFontSize(10);
      return;
    }
    const stagedHostage=enemy&&this.mission.hostageScene&&this.openingActive&&!e.tracking?this.civilians.find(c=>c.guardId===e.id):null;
    const facing=stagedHostage?Math.atan2(stagedHostage.y-e.y,stagedHostage.x-e.x):e.facing;
    const pose=spritePose({type:enemy&&this.mission.hostageScene?'bankEnemy':v.type,id:e.id,facing:position.facing??facing,moving:moving||openingPhase==='bank-robbery',walked:openingPhase==='bank-robbery'?this.openingElapsed*2:walked,time:this.animationTime,crouched:!!e.inCover||posture==='kneeling',surrendered:surrender,arrested,down,shooting:action});
    const textured=this.textures.exists(pose.key)&&this.textures.get(pose.key).has(pose.frame);
    if(textured){
      const sprite=v.sprite;
      if(sprite.texture.key!==pose.key||sprite.frame.name!==pose.frame)sprite.setTexture(pose.key,pose.frame);
      sprite.setVisible(true).setDepth(2201+p.y*.1).setFlipX(pose.flip).setRotation(pose.rotation).setScale(s*49/309);
      if(down){sprite.setOrigin(.5,.53).setPosition(p.x,p.y-2*s).setTint(0x9ca5a6)}
      else {sprite.setOrigin(.5,1).setPosition(p.x+(pose.flip?pose.recoil:-pose.recoil)*s,p.y+pose.bob*s).setTint(isOfficer&&e.officer.loadout.uniform!=='uniform'?0xbac7af:0xffffff)}
    }else if(!down){
      // Sikker reservegrafik ved manglende atlas, uden at ændre spilreglerne.
      const fallback=characterPose({facing:e.facing,moving,time:moving?this.sim.time:this.animationTime,id:e.id,sprint:e.sprint,crouched:!!e.inCover||posture==='kneeling',surrendered:surrender,arrested,shooting:action});
      drawCharacter(g,{officer:isOfficer,enemy,color,weapon:enemy?'patrol-sidearm':isOfficer?e.officer.loadout.weapon:null},fallback);
    }
    if(down){
      if(!textured)g.fillStyle(color,.7).fillRoundedRect(-15,-4,30,7,3);
      v.label.setText(isOfficer?'DOWN':'S'+e.id+' · NEUTRALIZED').setColor('#d2dcdf');
      if(enemy)v.label.setBackgroundColor('#263238').setPadding(4,2);return;
    }

    if(arrested){g.fillStyle(0x17392e,1).fillCircle(12,-27,6);g.lineStyle(2,0xb6f2cb,1).lineBetween(9,-27,11,-25).lineBetween(11,-25,15,-30);v.label.setText('S'+e.id+' · ARRESTED').setColor('#c7f5d6').setBackgroundColor('#17392e').setPadding(4,2);return}
    if(this.controller.settings.healthBars&&(isOfficer||enemy)){const hp=e.hp/e.maxHp;g.fillStyle(0x101b23,.95).fillRoundedRect(-13,-65,26,5,2).fillStyle(hp>.45?outline:0xf3917a).fillRoundedRect(-12,-64,Math.max(1,24*hp),3,1)}
    if(enemy&&this.mission.hostageScene&&e.state==='hostile'&&this.sim.visibleToSquad(e)){const r=Math.max(0,e.resolve/e.maxResolve);g.fillStyle(0x152832).fillRoundedRect(-13,-71,26,4,1).fillStyle(0xe4c77c).fillRoundedRect(-12,-70,24*r,2,1)}
    if(this.controller.settings.healthBars&&isOfficer){g.fillStyle(0x152832).fillRoundedRect(-13,-71,26,4,1).fillStyle(0x86cde9).fillRoundedRect(-12,-70,Math.max(1,24*e.stamina/e.maxStamina),2,1)}
    if(isOfficer&&e.detected){g.fillStyle(0xff9b82,1).fillCircle(0,-73,3)}
    if(isOfficer&&e.inCover){g.lineStyle(2,0xa0e6bc,.9).strokeEllipse(0,1,31,13)}
    if(isOfficer&&e.shieldUntil>this.sim.time){g.lineStyle(2,0x8dd6f4,.83).strokeEllipse(0,-25,38,62)}
    const priority=enemy&&this.mission.priorityId===e.id;
    if(priority&&!arrested&&!down){g.lineStyle(1.7,0xf5db89,1).strokeEllipse(0,1,33,15);g.fillStyle(0xf5db89).fillTriangle(-4,-73,4,-73,0,-67)}
    const shortName=isOfficer?[...e.officer.name.split(' ')[0]].slice(0,12).join('').toUpperCase():'';
    // Kompakt kortlabel; hele navnet står i HUD og squad. AI-adfærd ses i Contacts.
    const text=isOfficer?(selected?shortName+(e.inCover?' · COVER':''):String(e.id)):enemy?('S'+e.id+' · '+(surrender?'SURRENDERED':'HOSTILE')+(priority?' · PRIORITY':protectedContact(this.sim,e)?' · PROTECTED':'')):(e.state==='evacuating'?('C'+e.id+' · '+(e.waiting?'NEEDS ESCORT':e.regrouping?'REGROUPING':'FOLLOWING '+(this.sim.escortFor(e)?.officer.name.toUpperCase()||'OFFICER'))):'C'+e.id+(this.mission.hostageScene?(this.sim.hostageStatus(e)==='held'?' · HELD':' · RELEASED'):''));
    if(this.openingActive&&this.mission.hostageScene&&v.type==='civilian'){v.label.setText('C'+e.id).setFontSize(10).setColor('#ffdf9a').setVisible(true);return;}
    v.label.setText(text).setColor(isOfficer?'#dceefc':enemy?(surrender?'#ffe6a3':'#ffc2bc'):'#ffdf9a');if(enemy)v.label.setBackgroundColor(surrender?'#47381d':'#44282b').setPadding(4,2);
  }
  /** Nye civillianer fra scenariehændelser får også en figur og label på kortet. */
  syncViews(){
    for(const [type,entities] of [['enemy',this.enemies],['civilian',this.civilians]])for(const entity of entities){
      if(!this.views.some(v=>v.entity===entity))this.views.push({...this.entityView(entity),type});
    }
  }
  /** Viser kendte dele af den planlagte rute uden at afsløre ukendte områder. */
  renderPlans(){
    const g=this.planGraphic;g.clear();
    if(!this.sim.planning)return;
    for(const u of this.group?this.units.filter(u=>u.hp>0):[this.activeUnit]){
      if(!u||u.hp<=0)continue;
      const plan=this.sim.plans.get(u.id);
      if(plan?.type==='hold')continue;
      const path=plan?plan.preview:u.path;
      const points=[this.world.project(u.x,u.y)];
      for(const cell of path){
        if(!this.sim.fog.state(cell.x,cell.y))break;
        points.push(this.world.project(cell.x+.5,cell.y+.5));
      }
      if(points.length>1){
        g.lineStyle(2,0xd9ec9d,.85).strokePoints(points,false);
        for(const pt of points.slice(1))g.fillStyle(0xd9ec9d,.7).fillCircle(pt.x,pt.y,2);
      }
    }
  }
  /** Kenney-partikler: kun visuelle effekter; ingen ændring i skud eller gameplay. */
  shotParticle(index,key,p,size,alpha,tint=0xffffff){
    if(!this.textures.exists(key))return;
    const sprite=this.particleViews[index]??(this.particleViews[index]=this.add.image(0,0,key).setDepth(2601));
    sprite.setTexture(key).setPosition(p.x,p.y).setDisplaySize(size,size).setAlpha(alpha).setTint(tint).setVisible(true);
  }
  /** Gentegn dynamiske elementer ud fra simulationen. */
  render(){this.syncViews();drawDoors(this);this.renderPlans();if(this.fogRevision!==this.sim.fog.revision){this.fogRevision=this.sim.fog.revision;this.world.drawFog(this.fogGraphic,this.sim.fog)}this.renderExtraction();this.renderCover();this.renderControl();if(this.sim.time-this.lastVision>.11||this.lastVision<0)this.renderVision();for(const v of this.views)this.renderActor(v);this.renderArrival();const g=this.effects;g.clear();if(this.openingActive&&this.sim.opening[this.openingIndex]?.phase==='bank-incident'&&this.openingElapsed<.18&&this.bankGuardView){const p=this.world.project(this.bankGuardView.entity.x,this.bankGuardView.entity.y);g.fillStyle(0xffe6a2,.65).fillCircle(p.x,p.y-22,9);g.fillStyle(0xfff4cc,.8).fillCircle(p.x,p.y-22,3)}let particleIndex=0;for(const p of this.particleViews)p.setVisible(false);
    for(const ev of this.sim.events){
      if(ev.type==='shot'){if(!this.sim.visibleToSquad(ev.from)||!this.sim.visibleToSquad(ev.to))continue;const a=this.world.project(ev.from.x,ev.from.y,.6),b=this.world.project(ev.to.x,ev.to.y,.6);if(this.controller.settings.effects){g.lineStyle(2,ev.enemy?0xff8979:0xe9e9a1,Math.min(1,ev.ttl*8)).lineBetween(a.x,a.y,b.x,b.y);g.fillStyle(ev.enemy?0xff996f:0xfbe9ad,.85).fillCircle(a.x,a.y,4);if(!ev.miss)g.fillCircle(b.x,b.y,3);const fade=Math.min(1,ev.ttl*8);this.shotParticle(particleIndex++,'flash00',a,this.world.t*.50,fade,0xffdca3);if(!ev.miss)this.shotParticle(particleIndex++,'whitePuff00',b,this.world.t*(.4+(1-fade)*.35),fade*.65)}if(!this.seenEvents.has(ev)){this.seenEvents.add(ev);this.controller.audio.play('combat')}}
      else if(ev.type==='skill'&&this.controller.settings.effects){const p=this.world.project(ev.x,ev.y);g.lineStyle(2,0x9beae0,ev.ttl*1.5).strokeEllipse(p.x,p.y,(.65-ev.ttl)*100,(.65-ev.ttl)*50)}
    }
  }
  /** Phasers frame-loop: opdatér simulation og grafik samt HUD. */
  /** Genåbn den samme samtale én gang, når næste planlægningsrunde begynder. */
  resumeBankDialogue(){
    if(!this.sim.planning||this.resumeBankContact==null)return;
    const id=this.resumeBankContact;
    this.resumeBankContact=null;
    if(this.sim.dialogueContact(id))this.controller.openBankDialogue(this,id);
  }

  update(_time,delta){
    if(this.controller?.settings.motion&&!this.paused)this.animationTime+=Math.min(.1,delta/1000);
    if(!this.views||this.paused||this.finished)return;
    if(this.openingActive){this.animateOperation(Math.min(.3,delta/1000));return}
    const c=this.cameras.main,k=this.cameraKeys,step=Math.min(delta,50)*.50/c.zoom;if(k){if(k.left.isDown)c.scrollX-=step;if(k.right.isDown)c.scrollX+=step;if(k.up.isDown)c.scrollY-=step;if(k.down.isDown)c.scrollY+=step}
    if(k&&(k.left.isDown||k.right.isDown||k.up.isDown||k.down.isDown))this.constrainCamera();
    this.sim.tick(delta/1000*this.controller.settings.turnSpeed);this.render();
    if(this.activeUnit?.hp<=0){const next=this.units.findIndex(u=>u.hp>0);if(next>=0)this.selected=next}
    this.resumeBankDialogue();
    if(_time-this.lastHud>180){this.lastHud=_time;this.controller.updateMission(this)}
    if(this.sim.result){this.finished=true;this.controller.updateMission(this);if(this.sim.result==='success')this.controller.completeMission(this);else this.controller.failMission(this)}
  }
}
