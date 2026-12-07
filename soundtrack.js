/* Original piece for the birthday house. No recording, media fetch, or external audio. */
(function(){
  'use strict';
  const tempo=.78,motif=[69,76,74];
  const score=[
    [45,57,60,64,72,null,76,null,74,null,72,null],
    [41,53,57,60,69,null,72,null,76,null,77,null],
    [48,55,60,64,76,null,74,null,72,null,67,null],
    [43,55,59,62,69,null,74,null,71,null,null,null],
    [45,57,60,64,72,null,76,null,74,null,72,null],
    [41,53,57,60,72,null,69,null,67,null,69,null],
    [50,57,62,65,74,null,76,null,77,null,74,null],
    [43,55,59,62,71,null,67,null,69,null,null,null]
  ];
  class RoomScore {
    constructor(){
      this.ctx=null; this.enabled=false;this.pending=false;this.phase='opening';this.next=0;this.step=0;this.job=0;this.epoch=0;this.notices=new Set();document.addEventListener?.('visibilitychange',()=>{if(!document.hidden&&this.enabled){this.next=this.ctx.currentTime+.04;this.pump();this.notify();}});
    }
    subscribe(fn){this.notices.add(fn);fn(this.enabled&&this.ctx?.state==='running');return ()=>this.notices.delete(fn);}
    notify(){for(const fn of this.notices)fn(this.enabled&&this.ctx?.state==='running');}
    boot(){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
      const c=this.ctx=new AC(),master=this.master=c.createGain();
      this.bed=c.createGain();this.front=c.createGain();master.gain.value=.58;this.bed.gain.value=.76;this.front.gain.value=.94;
      this.bed.connect(master);this.front.connect(master);master.connect(c.destination);c.addEventListener?.('statechange',()=>this.notify());
      return true;
    }
    async start(){
      if(this.enabled||this.pending)return this.enabled;
      this.pending=true;const epoch=this.epoch;
      try{
        if(!this.ctx&&!this.boot())return false;
        await this.ctx.resume();if(epoch!==this.epoch||this.ctx.state!=='running')return false;
        this.enabled=true;const c=this.ctx;this.master.gain.setTargetAtTime(.58,c.currentTime,.07);
        this.next=c.currentTime+.04;
        if(this.phase==='opening'&&!this.step){this.phrase(motif.slice(0,2),[0,.84],.132,1.47);this.next=c.currentTime+2.25;}
        if(this.phase==='ending-wait')this.phrase(motif.slice(0,2),[0,.7],.10,1.35);
        if(this.phase==='ending')this.phrase([motif[2]],[0],.125,1.75);
        this.pump();
        this.job=setInterval(()=>this.pump(),105);
        return true;
      }catch{return false;}
      finally{this.pending=false;this.notify();}
    }
    rewind(){this.step=0;this.next=0;}
    stop(){
      this.epoch++;if(this.enabled){this.enabled=false;this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.025);}
      clearInterval(this.job);this.notify();
    }
    toggle(){if(this.enabled&&this.ctx?.state==='running'){this.stop();return false;} if(this.enabled){this.stop();}return this.start();}
    setPhase(next){
      if(this.phase===next)return;this.phase=next;
      if(!this.ctx)return;
      const current=this.ctx.currentTime;
      const level={opening:.74,room:.79,read:.57,candle:.36,hush:0,'ending-wait':0,ending:.37}[next]??.74;
      this.bed.gain.setTargetAtTime(level,current,next==='hush'?.08:.32);
      if(next==='ending-wait'&&this.enabled)this.phrase(motif.slice(0,2),[.12,.73],.10,1.35);
      if(next==='ending'&&this.enabled){
        this.phrase([motif[2]],[.025],.125,1.75);this.next=current+2.2;this.step=0;
      }
    }
    note(midi,at,peak,length,channel=this.bed,shade=1){
      if(!this.enabled)return;
      const c=this.ctx,g=c.createGain();g.connect(channel);
      g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+.035);
      g.gain.exponentialRampToValueAtTime(Math.max(.001,peak*.23),at+.33);
      g.gain.exponentialRampToValueAtTime(.0001,at+length);
      const hz=440*2**((midi-69)/12),partial=[1,2.001,3.004],mix=[.83,.13*shade,.04*shade];
      partial.forEach((ratio,i)=>{
        const o=c.createOscillator(),a=c.createGain();o.frequency.value=hz*ratio;a.gain.value=mix[i];
        o.connect(a);a.connect(g);o.start(at);o.stop(at+length+.02);
        o.onended=()=>{o.disconnect();a.disconnect();if(i===2)g.disconnect();};
      });
    }
    phrase(notes,gaps,level=.082,length=1.2){
      if(!this.enabled)return;
      notes.forEach((note,i)=>this.note(note,this.ctx.currentTime+.025+gaps[i],level*(1-i*.07),length,this.front,1.16));
    }
    textureSound(kind){
      if(!this.enabled||this.ctx?.state!=='running')return;
      try{
        const c=this.ctx,purr=kind==='purr',len=purr?1.24:.31,count=Math.floor(c.sampleRate*len);
        const buffer=c.createBuffer(1,count,c.sampleRate),data=buffer.getChannelData(0);
        let seed=52013,smooth=0;
        for(let i=0;i<count;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const t=i/c.sampleRate,x=(seed/2147483648)-1;
          smooth=smooth*.91+x*.09;data[i]=purr?(smooth*.75+Math.sin(t*2*Math.PI*37)*.19)*(.40+.60*Math.sin(t*2*Math.PI*25)**2):smooth*.63+x*.12;
        }
        const src=c.createBufferSource(),filter=c.createBiquadFilter(),level=c.createGain(),at=c.currentTime+.007;
        src.buffer=buffer;filter.type=purr?'lowpass':'bandpass';filter.frequency.value=purr?183:1450;filter.Q.value=.52;
        level.gain.setValueAtTime(.0001,at);level.gain.exponentialRampToValueAtTime(purr?.20:.085,at+(purr?.14:.045));level.gain.exponentialRampToValueAtTime(.0001,at+len-.02);
        src.connect(filter);filter.connect(level);level.connect(this.front);src.start(at);src.onended=()=>{src.disconnect();filter.disconnect();level.disconnect();};
      }catch{}
    }
    bell(index){const notes=[72,74,76,79,81];this.phrase([notes[Math.min(4,Math.max(0,index-1))]],[0],.085,1.55);}
    pump(){
      if(!this.enabled||this.ctx.state!=='running'||document.hidden)return;
      const time=this.ctx.currentTime;
      if(this.next<time-.15)this.next=time+.04;
      while(this.next<time+.19){
        const i=this.step%8,b=score[Math.floor(this.step/8)%score.length],n=b[i+4],soft=this.phase==='ending'?.67:1;
        if(this.phase!=='hush'&&this.phase!=='ending-wait'){
          if(n!==null)this.note(n,this.next,.117*soft*(i===0?1:.89),1.9);
          if(i===0||i===4)this.note(b[0]+(i===4?12:0),this.next+.024,.064*soft,2.2,this.bed,.55);
          if(i%2===1)this.note(b[1+((i-1)/2)%3],this.next+.035,.041*soft,1.64,this.bed,.72);
        }
        this.step++;this.next+=tempo;
      }
    }
  }
  window.RoomScore=RoomScore;
})();
