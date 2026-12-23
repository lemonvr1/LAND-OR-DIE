import {broken} from './sim.js'
let ctx,volume,motor,bass,engine,air,filter,seq=0,prior='',last=0
export function startSound(){
 try{
 if(ctx){ctx.resume();return}
 ctx=new AudioContext()
 volume=ctx.createGain();volume.connect(ctx.destination)
 engine=ctx.createGain();engine.gain.value=0;engine.connect(volume)
 function hum(type){const o=ctx.createOscillator();o.type=type;o.connect(engine);o.start();return o}
 motor=hum('triangle');bass=hum('sine')
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 const src=ctx.createBufferSource();src.buffer=noise;src.loop=true
 filter=ctx.createBiquadFilter();filter.type='lowpass';air=ctx.createGain();air.gain.value=0
 src.connect(filter);filter.connect(air);air.connect(volume);src.start()
 }catch{}
}
export function ping(hz=670,duration=.16,delay=0,type='sine'){
 if(!ctx)return
 const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.85,t+duration)
 o.connect(g);g.connect(volume);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.08,t+.009)
 g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.start(t);o.stop(t+duration)
}
export function audio(s,enabled,voice){
 if(!ctx)return
 const t=ctx.currentTime
 volume.gain.setTargetAtTime(enabled&&s&&!s.paused?.8:0,t,.04)
 if(!s||!enabled||s.paused)return
 if(seq!==s.seq){
  seq=s.seq;ping(s.final?112:584);ping(s.final?74:804,.36,.15)
  if(voice&&'speechSynthesis'in window&&s.notice&&!broken(s,'Broken intercom')&&!broken(s,'Radio outage')){
   speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s.notice.replaceAll('/',' '));u.volume=.67;u.rate=1.03;speechSynthesis.speak(u)
  }
 }
 if(prior!==s.final&&s.final&&s.final!=='Arrived')ping(100,1.4,0,'sawtooth')
 prior=s.final
 if((s.rush||broken(s,'Engine flare')||s.air&&s.fuel<12)&&t-last>1.32&&!s.final){ping(362);ping(502,.22,.24);last=t}
 motor.frequency.setTargetAtTime(56+120*s.power,t,.13);bass.frequency.setTargetAtTime(36+s.speed*.65,t,.1)
 engine.gain.setTargetAtTime(s.final?0:.013+s.power*.034,t,.2)
 filter.frequency.setTargetAtTime(s.weather==='Hail'?2300:420+s.speed*7,t,.15)
 air.gain.setTargetAtTime(s.speed*.001+(['Rain','Storm','Hail'].includes(s.weather)?.12:.005),t,.15)
}
