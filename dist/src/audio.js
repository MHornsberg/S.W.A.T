/** LYD: lokale indspilninger, browser-TTS og spillets lydeffekter. */
const BANK_OFFICER_VOICES = Object.freeze({
  "Release the hostages, then we can negotiate.": "officer-01.mp3",
  "Show us that you are willing to cooperate. Release one person.": "officer-02.mp3",
  "No one else needs to get hurt. Let one person go.": "officer-03.mp3",
  "Tell me what you need. I am listening.": "officer-04.mp3",
  "I heard what you said. What is keeping us from reaching an agreement?": "officer-05.mp3",
  "I hear your frustration. Tell me what you want to say.": "officer-06.mp3",
  "We want everyone to be safe. Can we agree on that?": "officer-07.mp3",
  "There are people waiting for news. Can you tell us they are unharmed?": "officer-08.mp3",
  "Please keep the people inside safe while we talk.": "officer-09.mp3",
  "Let us keep talking before anyone makes another decision.": "officer-10.mp3",
  "We are still here. Let us continue this conversation.": "officer-11.mp3",
  "Wait. Do not end this conversation. We can still talk.": "officer-12.mp3",
  "There is no agreement yet. We can discuss your demands.": "officer-13.mp3",
  "We have not reached an agreement. What can we discuss next?": "officer-14.mp3",
  "We have not agreed to your demands, but the conversation is not over.": "officer-15.mp3",
});

/** Find den indspillede replik, hvis den findes. */
function recordedClip(line) {
  if(line.speaker==='dispatch'&&line.text.includes('Ashport Central Bank'))return 'dispatch-211.mp3';
  return line.speaker==='officer'?BANK_OFFICER_VOICES[line.text]:null;
}

/** Lokal lydafspilning med fallback til spillets eksisterende oplæser. */
export class AudioFeedback {
  /** Gem adgang til brugerens lydindstillinger. */
  constructor(getSettings){
    this.getSettings=getSettings;
    this.ctx=null;
    this.voiceRun=0;
    this.voicePlayer=null;
    this.dispatchStatus='idle';
  }
  /** Afspil en simpel effekt via Web Audio, hvis lyd er aktiveret. */
  play(type='click'){
    const settings=this.getSettings(),volume=settings.muted?0:Number(settings.volume)/100;if(!volume)return;
    try{this.ctx??=new (window.AudioContext||window.webkitAudioContext)();const c=this.ctx;if(c.state==='suspended')c.resume().catch(()=>{});
      const osc=c.createOscillator(),gain=c.createGain();osc.type=type==='combat'?'triangle':'sine';osc.frequency.setValueAtTime(type==='combat'?115:type==='success'?520:240,c.currentTime);osc.frequency.exponentialRampToValueAtTime(type==='combat'?48:type==='success'?830:330,c.currentTime+.10);gain.gain.setValueAtTime((type==='combat'?.022:.055)*volume,c.currentTime);gain.gain.exponentialRampToValueAtTime(.001,c.currentTime+.15);osc.connect(gain);gain.connect(c.destination);osc.start();osc.stop(c.currentTime+.2)
    }catch{}
  }
  /** Start radiooptagelsen direkte i brugerens Deploy-klik.
   *  Ingen syntetisk stemme ved fejl: vis status og tilbyd genafspilning.
   */
  playDispatch() {
    this.stopSpeech();
    const settings=this.getSettings();
    if(settings.muted||settings.speech===false||!Number(settings.volume)){
      this.dispatchStatus='muted';
      return;
    }
    const run=this.voiceRun;
    this.dispatchStatus='loading';
    if(typeof globalThis.Audio!=='function'){
      this.dispatchStatus='unavailable';
      return;
    }
    try {
      const player=new Audio(new URL('../assets/voices/bank/dispatch-211.mp3',import.meta.url).href);
      this.voicePlayer=player;
      player.volume=Math.max(0,Math.min(1,Number(settings.volume)/100));

      const finish=status=>{
        if(run!==this.voiceRun||this.voicePlayer!==player)return;
        player.onended=null;
        player.onerror=null;
        player.onplaying=null;
        this.voicePlayer=null;
        this.dispatchStatus=status;
      };

      player.onplaying=()=>{
        if(run===this.voiceRun&&this.voicePlayer===player)this.dispatchStatus='playing';
      };
      player.onended=()=>finish('complete');
      player.onerror=()=>finish('unavailable');

      // play() skal kaldes synkront, mens browseren accepterer brugerens klik.
      const playback=player.play();
      playback?.then?.(()=>{
        if(run===this.voiceRun&&this.voicePlayer===player)this.dispatchStatus='playing';
      },error=>finish(error?.name==='NotAllowedError'?'blocked':'unavailable'));
    }catch(error){
      this.voicePlayer=null;
      this.dispatchStatus=error?.name==='NotAllowedError'?'blocked':'unavailable';
    }
  }

  /**
   * Bankdialog: brug kun den optagelse, der svarer til den viste tekst.
   * Ved en redigeret eller manglende MP3 afspilles ikke en robotstemme.
   */
  playBankDialogue(lines, onStatus=()=>{}) {
    this.stopSpeech();
    const settings=this.getSettings();
    if(settings.muted||settings.speech===false||!Number(settings.volume)){
      onStatus('muted');
      return false;
    }
    const run=this.voiceRun;
    let problem=null;
    const notify=status=>{
      if(run===this.voiceRun)onStatus(status);
    };
    const next=index=>{
      if(run!==this.voiceRun)return;
      if(index>=lines.length){
        notify(problem||'complete');
        return;
      }

      const line=lines[index];
      const filename=line.audio;
      // Filnavnet er lokalt i bankens lydmappe; undgå eksterne URL'er.
      if(!filename||!(/^[a-zA-Z0-9_.-]+\.mp3$/i.test(filename))||
          line.text!==line.recordedText||typeof globalThis.Audio!=='function'){
        problem='missing';
        next(index+1);
        return;
      }

      notify('loading');
      let player;
      let settled=false;
      const finish=status=>{
        if(settled||run!==this.voiceRun)return;
        settled=true;
        if(player){
          player.onended=null;
          player.onerror=null;
          player.onplaying=null;
          if(this.voicePlayer===player)this.voicePlayer=null;
        }
        if(status==='blocked'){
          notify('blocked');
          return;
        }
        if(status==='missing')problem='missing';
        next(index+1);
      };

      try {
        player=new Audio(new URL('../assets/voices/bank/'+filename,import.meta.url).href);
        this.voicePlayer=player;
        player.volume=Math.max(0,Math.min(1,Number(settings.volume)/100));
        player.onplaying=()=>notify('playing');
        player.onended=()=>finish('complete');
        player.onerror=()=>finish('missing');
        const playback=player.play();
        playback?.then?.(()=>{
          if(!settled)notify('playing');
        },error=>finish(error?.name==='NotAllowedError'?'blocked':'missing'));
      }catch(error){
        finish(error?.name==='NotAllowedError'?'blocked':'missing');
      }
    };
    next(0);
    return true;
  }

  /** Brug samme statusindikator for bankens indtalte introscener. */
  playOpeningVoice(line){
    return this.playBankDialogue([line],status=>{this.dispatchStatus=status});
  }

  /** Afspil indspillede replikker i rækkefølge. Øvrige replikker bruger eksisterende TTS. */
  speakDialogue(lines) {
    const settings=this.getSettings();
    if(settings.muted||settings.speech===false||!settings.volume||!lines.length)return false;
    // Den eksisterende TTS-rute bruges fortsat til ikke-indspillede replikker.
    if(typeof globalThis.Audio!=='function'||!lines.some(recordedClip))return this.speakNative(lines);
    this.stopSpeech();
    const run=this.voiceRun;
    this.playVoiceLine(lines,0,run);
    return true;
  }

  playVoiceLine(lines,index,run) {
    if(run!==this.voiceRun||index>=lines.length)return;
    const settings=this.getSettings();
    if(settings.muted||settings.speech===false||!settings.volume)return;
    const line=lines[index],file=recordedClip(line);
    const next=()=>this.playVoiceLine(lines,index+1,run);
    const fallback=()=>{
      if(run!==this.voiceRun)return;
      if(!this.speakNative([line],next,false))next();
    };
    if(!file){fallback();return;}
    try {
      const player=new Audio(new URL('../assets/voices/bank/'+file,import.meta.url).href);
      this.voicePlayer=player;
      player.volume=Math.max(0,Math.min(1,Number(settings.volume)/100));
      let settled=false;
      const complete=(failed=false)=>{
        if(settled)return;
        settled=true;
        player.onended=null;player.onerror=null;
        if(this.voicePlayer===player)this.voicePlayer=null;
        if(run!==this.voiceRun)return;
        if(failed)fallback();else next();
      };
      player.onended=()=>complete();
      player.onerror=()=>complete(true);
      const playing=player.play();
      if(playing?.catch)playing.catch(()=>complete(true));
    }catch{fallback();}
  }

  /** Den eksisterende browser-TTS, også når en lokal lydfil ikke kan læses. */
  speakNative(lines,onDone=null,cancel=true) {
    const settings=this.getSettings(), synth=globalThis.speechSynthesis;
    if(settings.muted||settings.speech===false||!settings.volume||!synth||typeof globalThis.SpeechSynthesisUtterance!=='function')return false;
    try {
      if(cancel)this.stopSpeech();
      const voices=synth.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en'));
      for(const [index,line] of lines.entries()) {
        const speech=new SpeechSynthesisUtterance(line.speaker==='dispatch'?line.text.replace(/\b211\b/g,'two-eleven'):line.text);
        speech.lang='en-US';
        speech.volume=Math.max(0,Math.min(1,Number(settings.volume)/100));
        // Bevar stemmens naturlige toneleje i stedet for at gøre den kunstigt dyb.
        speech.rate=line.speaker==='suspect'?.98:1;
        speech.pitch=1;
        const voice=voices[line.speaker==='suspect'&&voices.length>1?1:0];
        if(voice)speech.voice=voice;
        if(onDone&&index===lines.length-1){
          let done=false;
          speech.onend=speech.onerror=()=>{if(!done){done=true;onDone()}};
        }
        synth.speak(speech);
      }
      return true;
    }catch{return false;}
  }

  stopSpeech() {
    this.voiceRun++;
    this.dispatchStatus='idle';
    if(this.voicePlayer){
      this.voicePlayer.onended=null;this.voicePlayer.onerror=null;this.voicePlayer.onplaying=null;
      this.voicePlayer.pause();this.voicePlayer=null;
    }
    try{globalThis.speechSynthesis?.cancel()}catch{}
  }
}
