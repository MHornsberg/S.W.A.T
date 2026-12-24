/** LYD: browsergenererede lydeffekter, styret af indstillinger. */
// Original, synthesized UI feedback; no music files or external audio requests.
/** Klasse til lydfeedback uden eksterne lydfiler. */
export class AudioFeedback {
  /** Gem adgang til brugerens lydindstillinger. */
  constructor(getSettings){this.getSettings=getSettings;this.ctx=null}
  /** Afspil en simpel effekt via Web Audio, hvis lyd er aktiveret. */
  play(type='click'){
    const settings=this.getSettings(),volume=settings.muted?0:Number(settings.volume)/100;if(!volume)return;
    try{this.ctx??=new (window.AudioContext||window.webkitAudioContext)();const c=this.ctx;if(c.state==='suspended')c.resume().catch(()=>{});
      const osc=c.createOscillator(),gain=c.createGain();osc.type=type==='combat'?'triangle':'sine';osc.frequency.setValueAtTime(type==='combat'?115:type==='success'?520:240,c.currentTime);osc.frequency.exponentialRampToValueAtTime(type==='combat'?48:type==='success'?830:330,c.currentTime+.10);gain.gain.setValueAtTime((type==='combat'?.022:.055)*volume,c.currentTime);gain.gain.exponentialRampToValueAtTime(.001,c.currentTime+.15);osc.connect(gain);gain.connect(c.destination);osc.start();osc.stop(c.currentTime+.2)
    }catch{}
  }
}
