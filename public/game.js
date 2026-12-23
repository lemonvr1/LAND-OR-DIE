import * as T from './three.js'
import {newFlight,action,step,planes,modes,skies,tools,jobs,broken,guidance,route,field,onStrip,ground,obstacle,event,clamp,angle} from './sim.js'
import {V,group,box,bake,oval,person,airframe,world,screen,drop,colors,parachute,cyl} from './art.js'
import {cabin,prop} from './interior.js'
import {startSound,audio,ping} from './sound.js'
const $=id=>document.getElementById(id),show=(id,v)=>$(id).hidden=!v
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('lod4.'+key))??def}catch{return def}}
const store=(key,obj)=>{try{localStorage.setItem('lod4.'+key,JSON.stringify(obj));return true}catch{return false}}
const options=read('prefs',{sound:true,speech:false,snap:true,comfort:true,low:false})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.09,6000)
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local')
document.body.prepend(renderer.domElement)
const rig=group(scene),ship=group(scene),sky=world(scene)
rig.add(cam)
const ray=new T.Raycaster(),pointer=new T.Vector2(),look=V(),quat=new T.Quaternion(),up=V(0,1,0)
const beacon=group(scene),marker=new T.MeshBasicMaterial({color:0x4effcc,transparent:true,opacity:.75})
for(const d of [-1,1]){box(beacon,d*12,32,0,30,4,4,0x0d6251).rotation.z=d*.48;box(beacon,d*12,32,2,26,2.7,2.7,0x6affdb).rotation.z=d*.48}
box(beacon,0,14,0,1.1,25,1.1,0x56ffd9).material=marker
const burst=group(scene),sparks=group(scene)
for(let j=0;j<36;j++){
 const a=oval(burst,0,0,0,1,1,1,j%3?0xff7638:0xffd273)
 a.material=new T.MeshBasicMaterial({color:j%3?0xff6635:0xffce61})
 box(sparks,0,0,0,.37,.37,1.4,[0xff6b2e,0xffcf3d,0x67fcec][j%3])
}
const shadow=cyl(scene,0,.17,0,1,.02,0x14282f)
shadow.material=new T.MeshBasicMaterial({color:0x0d2632,transparent:true,opacity:.22,depthWrite:false})
const remote=group(scene),other=person(remote,0xf8702c,2),chute=parachute(rig),otherChute=parachute(remote)
const viewer=group(rig),board=screen(viewer,0,0,0,1.49,1.09,1080,790)
const visor=screen(rig,0,0,0,1.42,.202,1080,154)
const otherHands=[0,1].map(()=>oval(remote,0,0,0,.071,.079,.11,0xe2ab76))
function buggy(parent){
 const b=group(parent)
 box(b,0,.4,0,1.43,.34,2.01,0xffad26);box(b,0,.72,.46,1.22,.61,.18,0x15354b)
 box(b,0,1.99,0,1.54,.12,2.09,0xf9ebd5)
 for(const d of [-1,1])for(const e of [-1,1]){
  box(b,d*.67,1.22,e*.81,.052,1.48,.052,0x223242)
  cyl(b,d*.696,.281,e*.686,.265,.16,0x172e3c).rotation.z=1.57
 }
 return bake(b)
}
const car=buggy(scene),otherCar=buggy(remote)
const self=group(scene),ownRig=person(self,0x2082ad,1),ownCanopy=parachute(self)
const wingView=group(ship)
for(const d of [-1,1]){
 const wing=box(wingView,d*6,.07,1,8.1,.29,2.95,0xd1dde5)
 wing.rotation.y=-d*.33
 box(wingView,d*9.76,.51,2.29,.17,1.21,2.94,0xff673c)
}
const ember=group(ship)
for(let i=0;i<18;i++)oval(ember,0,0,0,1,1,1,i%2?0xff692d:0xffab48)
const smoke=group(scene)
for(let i=0;i<12;i++)oval(smoke,0,0,0,1,1,1,i%2?0x5c666f:0x89949b)
let S=null,model,inside,preview,choice=0,paint=0,party=0,who=0,sock=null,room='',pending=false,partner=null
let tick=0,last=0,lastInput=0,keys={},local=V(),yaw=0,pitch=0,role='',cart=false,third=false,visibleEnd=false
let drag=null,toolModel,oldTool='',otherTool,otherHeld='',cachedBar='',quick='',quickActions=[],quickStamp='',focus='',status='',until=0
let results=read('log',[]),trace=[],replay=null,recorded=false,debug=false,impact=0,wasFinal=false,tab='',pausedBySheet=false
let traceTime=0,lastSave=0,received=0,netPrev=null,netState=null
const xr=()=>renderer.xr.isPresenting
const roleNow=()=>S?.roles[who]||'pilot'
const outdoors=r=>['ground','glide'].includes(r)
const offline=()=>!sock
const hint=(m,d=3)=>{status=m;until=performance.now()+1000*d}
const modeInfo=[
 'Learn the controls on a short, clear route to Pine Ridge. No emergencies.',
 'A wide runway and occasional cabin calls. Take a crew member or fly solo.',
 'A longer route with changing weather and equipment faults.',
 'Fly between towers to a narrow city runway. Expect frequent emergencies.',
 'A stormy approach with up to four simultaneous faults.',
 'Land, restock and keep flying. Each leg adds pressure. Track your best distance.',
 'Explore, glide or practice landings at your own pace. No scheduled emergencies.',
 'Choose your weather, passengers, route length and emergency frequency.'
]
function resize(){
 if(xr())return
 renderer.setPixelRatio(options.low?.8:Math.min(devicePixelRatio,1.45))
 renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
onresize=resize;resize()
function setup(){
 const mode=$("mode").value
 return {mode,plane:choice,paint,weather:$('weather').value,night:$('night').checked,seed:mode===modes[7]?$ ('seed').value:1423,city:$('city').checked,count:$('count').value,long:$('long').checked,period:$('period').value}
}
function build(s,menu=false){
 if(model)drop(model)
 model=airframe(ship,s)
 if(inside){drop(inside.root);inside=null}
 if(!menu)inside=cabin(ship,s)
}
function paintPreview(){
 const a=planes[choice];$('model').textContent=a.name;$('modelTag').textContent=a.tag.toUpperCase()
 $('stats').textContent=a.rows*2+' seats   ·   '+a.max+' m/s top speed'
 $('count').max=a.rows*2;$('count').value=Math.min(a.rows*2,+$('count').value)
 Array.from($('livery').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===paint))
 preview=newFlight({plane:choice,paint,mode:'Easy'})
 build(preview,true);ship.position.set(0,326,-1390)
}
for(const [j,c] of colors.entries()){
 const el=$('livery').children[j];el.style.background='#'+c.toString(16).padStart(6,'0')
 el.onclick=()=>{paint=j;paintPreview()}
}
$('prev').onclick=()=>{choice=(choice+2)%3;paintPreview()}
$('next').onclick=()=>{choice=(choice+1)%3;paintPreview()}
for(const v of modes)$('mode').add(new Option(v,v))
for(const v of skies)$('weather').add(new Option(v,v))
function panel(){
 show('plan',party!==2);show('fleet',party!==2);show('join',party===2)
 show('custom',$('mode').value===modes[7])
 $('brief').textContent=modeInfo[$('mode').selectedIndex]
 $('start').textContent=['Start flight','Create room','Join flight'][party]
 $('start').disabled=pending;show('resume',!party&&read('save',null)?.version===4)
 Array.from($('crew').children).forEach((el,i)=>el.classList.toggle('active',i===party))
}
Array.from($('crew').children).forEach((b,i)=>b.onclick=()=>{if(!pending){party=i;$('message').textContent='';panel()}})
$('mode').onchange=panel
function positionRole(r){
 const old=role,oldYaw=yaw;role=r;cart=false;third=false;yaw=pitch=0;drag=null;grab=null;focus='';cachedBar='';quick=''
 if(r==='pilot')local.set(0,0,-6.415)
 if(r==='cabin'){local.set(0,0,old==='bay'?-1:-5.18);yaw=Math.PI}
 if(r==='bay')local.set(3.4,0,-1)
 if(r==='glide'){local.set(S.x+6,S.y+2.5,S.z);yaw=S.yaw}
 if(r==='ground'&&old==='glide')yaw=oldYaw
 if(r==='ground'&&old!=='glide')local.set(S.x+Math.cos(S.yaw)*6,0,S.z-Math.sin(S.yaw)*6)
}
function launch(s){
 pausedBySheet=false;S=s;trace=[];traceTime=0;lastSave=S.elapsed;wasFinal=visibleEnd=recorded=false;replay=null;partner=netPrev=netState=null
 build(s);role='';positionRole(roleNow());show('home',false);show('play',true);keys={};until=0;last=performance.now();tab='';$('sheet').close()
 if(room)hint('Room '+room+'  /  '+(who?'You are cabin crew':'Share this code with your crew'),7)
}
function join(){
 const code=$('code').value.trim().toUpperCase()
 if(party===2&&!/^[A-Z2-9]{5}$/.test(code)){$('message').textContent='Enter your pilot’s five-character code.';return}
 pending=true;panel()
 const c=sock=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host)
 const timeout=setTimeout(()=>{if(sock===c&&pending)c.close()},13000)
 c.onopen=()=>c.send(JSON.stringify({type:party===1?'host':'join',options:setup(),code}))
 c.onmessage=e=>{
  if(sock!==c)return
  const m=JSON.parse(e.data)
  if(m.type==='ready'){pending=false;clearTimeout(timeout);room=m.code;who=m.who;launch(m.s)}
  if(m.type==='restart')launch(m.s)
  if(m.type==='error'){$('message').textContent=m.message;c.close()}
  if(m.type==="state"&&!replay){
   netPrev=netState||m.s;netState=m.s;received=performance.now();S={...m.s};partner=m.poses[1-who]
  }
 }
 c.onclose=()=>{
  clearTimeout(timeout)
  if(sock!==c)return
  pending=false
  if(S)home('Room closed. Start a new crew flight.')
  else{sock=null;$('message').textContent||='Cannot reach the room server.';panel()}
 }
}
$('start').onclick=()=>{startSound();$('message').textContent='';if(!party)launch(newFlight(setup()));else join()}
$('resume').onclick=()=>{
 const save=read('save',null)
 if(!save||save.version!==4||save.final)return
 startSound();save.paused=false;launch(save)
 if(save.avatar){local.fromArray(save.avatar.pos);yaw=save.avatar.yaw;cart=save.avatar.cart}
}
function save(manual=false){
 if(!S||sock||S.final||S.debug||replay)return
 lastSave=S.elapsed
 const ok=store('save',{...S,paused:false,avatar:{pos:local.toArray(),yaw,cart}})
 if(manual)hint(ok?'Flight saved on this device':'Browser storage is unavailable')
}
function home(msg=''){
 if(xr())renderer.xr.getSession()?.end().catch(()=>{})
 closeSheet();if(S&&!replay){save();if(S.airtime>5)record()}
 const old=sock;sock=null;old?.close();room='';who=0;S=partner=null;replay=null;quick='';role='';keys={};focus='';cart=false;pitch=yaw=0
 show('play',false);show('home',true);$('sheet').close();tab='';$('message').textContent=msg;paintPreview();panel()
}
function restart(){
 if(replay)return stopReplay()
 if(who)return hint('The pilot controls restart')
 if(sock)return send('restart')
 const old=S
 launch(newFlight({...old,night:old.clock<.15,long:old.gap===7200,count:old.passengers.length}))
}
function send(a){if(sock?.readyState===1)sock.send(JSON.stringify({type:'action',a}))}
function command(a){
 if(!S||!a)return
 if(replay&&a!=='stopReplay'&&a!=='quick')return
 if(a==='home')return home()
 if(a==='restart')return restart()
 if(a==='quick')return menu('main')
 if(a==='record')return playReplay()
 if(a==='stopReplay')return stopReplay()
 if(a==='camera'){third=!third;return}
 if(a==='save')return save(true)
 if(a==='buggy'){if(role==='ground')cart=!cart;return}
 if(a==='rescue'&&outdoors(role)){
  if(S.air||S.speed>1||S.y>0)return hint('Wait for a parked aircraft')
  local.set(S.x+6,0,S.z);return
 }
 if(a==='board'&&(S.air||S.y>0||S.speed>=1))return hint('Wait for a parked aircraft')
 if(a==='board'&&Math.hypot(S.x-local.x,S.z-local.z)>26)return hint('Move closer or call pickup')
 if(a==='exit'&&(S.y>0||S.speed>1))return hint('Park first, or use Glide above 10 m')
 if(a==='glide'&&S.y<10)return hint('Glide is available above 10 m')
 
 if(a==='throttle')a='power:'+(S.power>.85?0:Math.min(1,S.power+.2))
 if(a==='yoke')return hint('Use the right stick or hold grip and move your controller')
 if(a==='tool' || a==='tools')return menu('tools')
 if(a==='crewlist')return menu('passengers')
 if(a==='rig')return menu('main')
 if(a==='pause'&&who)return
 if(sock)send(a);else action(S,0,a)
 if(a.startsWith('tool:'))ping(440)
}
function record(){
 if(recorded||replay||!S||S.debug)return
 recorded=true
 const entry={plane:S.plane,mode:S.mode,stamp:Date.now(),title:S.final||'Flight saved',meters:Math.round(S.distance),time:Math.round(S.airtime),landings:S.landings,grade:S.report?.grade||'—',role:who}
 results.unshift(entry);results=results.slice(0,100);store('log',results)
 if(trace.length>2)store('tape',{s:S,frames:trace})
 if(!sock&&S.final)store('save',null)
}
function capture(){
 if(S.paused||S.debug||S.elapsed<traceTime&&!S.final||recorded)return
 traceTime=S.elapsed+.18
 trace.push([S.elapsed,S.x,S.y,S.z,S.pitch,S.yaw,S.bank,S.wheels,S.speed,S.clock,S.weather])
 if(trace.length>18000)trace.splice(0,1000)
}
function playReplay(saved=false){
 if(replay||sock&&!S.final)return
 const tape=saved?read('tape',null):{s:S,frames:trace}
 if(!tape||tape.frames.length<2)return hint('Fly a little longer first')
 if(saved)launch(tape.s)
 replay={frames:tape.frames,old:S,saved,time:tape.frames[0][0],idx:0}
 S={...tape.s,paused:false,final:null,air:true};quick='';$('sheet').close();cachedBar=''
}
function stopReplay(){
 if(!replay)return
 const r=replay;replay=null;S=netState||r.old;visibleEnd=false;wasFinal=!!S.final;cachedBar=''
 if(r.saved){S=null;home()}
}
function playback(dt){
 const r=replay,f=r.frames;r.time+=dt
 if(r.time>=f.at(-1)[0])return stopReplay()
 while(r.idx<f.length-2&&f[r.idx+1][0]<r.time)r.idx++
 const a=f[r.idx],b=f[r.idx+1],v=clamp((r.time-a[0])/Math.max(.001,b[0]-a[0]),0,1)
 ;['elapsed','x','y','z','pitch','yaw','bank','wheels','speed','clock'].forEach((k,i)=>S[k]=a[i]+(k==='yaw'?angle(b[i]-a[i]):b[i]-a[i])*v)
 S.weather=a[10]
}
function actions(page){
 const pilot=role==='pilot',grounded=role==='ground',deck=role==='cabin',bay=role==='bay'
 if(replay)return [['Stop replay','stopReplay']]
 if(page==='passengers')return S.passengers.map((q,i)=>[q.name+' '+(q.panic?'PANIC':Math.ceil(q.calm)+'% '+q.need),'person:'+i])
 if(page==='tools')return [...tools.map(t=>[t,'tool:'+t]),['Empty hand','tool:'],['Use tool','repair']]
 if(page==='switches')return [['Gear','gear'],['Flaps','flaps'],['Seatbelts','belt'],['Level assist','assist'],['Wipers','wiper'],['Intercom','announce'],['Cabin light','light'],['Heat +','temp:up'],['Heat −','temp:down'],...(S.plane===2?[['Aurora','effect']]:[])]
 if(S.final&&grounded)return [['Board','board'],[cart?'Walk':'Drive cart','buggy'],['Pickup','rescue'],['Camera','camera'],...(!who?[['Fly again','restart']]:[]),['Flight plan','home']]
 if(S.final)return [...(!who?[['Fly again','restart']]:[]),...(trace.length>1?[['Replay','record']]:[]),...(S.y===0?[grounded?['Board','board']:['Explore','exit']]:[]),['Flight plan','home']]
 let a=[]
 if(pilot)a.push(['Switches','switches'],['Throttle +','more'],['Throttle −','less'])
 if(!who&&!outdoors(role))a.push([pilot?'Walk cabin':'Pilot seat','station'])
 if(deck||bay)a.push([bay?'Cabin':'Service bay','bay'],['Intercom','announce'],['Food cart','cart'])
 if(!outdoors(role)){
  a.push(['Tools','tools'],['Passengers','passengers'],['Use tool','repair'],S.air?['Glide','glide']:['Exit aircraft','exit'])
  if(!S.air)a.push(['Restock','supply'])
 }
 if(grounded)a.push(['Board','board'],[cart?'Walk':'Drive cart','buggy'],['Pickup','rescue'])
 a.push(['Camera','camera'])
 if(!who)a.push([S.paused?'Resume':'Pause flight','pause'])
 if(!sock&&!S.debug)a.push(['Save','save'])
 if(!who)a.push(['Restart','restart'])
 a.push(['Flight plan','home'])
 return a
}
const controlInfo=[
 ['Fly / turn','Arrows · right stick'],['Power + / −','E / Q · left stick ↑ / ↓'],['Brake on ground','Space · left trigger'],['Gear / flaps','G / F · cockpit switches'],['Level assist','L · LEVEL switch'],['Walk cabin / pilot','C · B as pilot'],['Walk / strafe','WASD · left stick'],['Select','Click · trigger'],['Look around','Drag · headset'],['View aircraft','V · Y'],['Crew menu','Esc · X'],['Use held tool','R · A'],['Hold yoke or lever','Grip then move hand']
]
function htmlRows(rows){return rows.map(([a,b])=>'<div class="line"><b>'+a+'</b><span>'+b+'</span></div>').join('')}
function dialog(name){
 tab=name;const b=$('body');b.replaceChildren()
 $('title').textContent=({log:'Flight log',main:'Flight menu',passengers:'Passengers',tools:'Crew kit',switches:'Cockpit',settings:'Settings',help:'Controls',dev:'Test console',end:S?.final==='Arrived'?'Flight complete':'Flight ended'})[name]||'Menu'
 const open=$('sheet').open
 if(!open){
  if(S&&!sock&&!S.final&&!replay&&!S.paused){S.paused=true;pausedBySheet=true}
  $('sheet').showModal();keys={}
 }
 function btn(t,fn,cls=''){const a=document.createElement('button');a.textContent=t;a.className=cls;a.onclick=fn;b.append(a,document.createTextNode(' '));return a}
 function note(t){const p=document.createElement('p');p.textContent=t;b.append(p)}
 if(name==='settings'){
  for(const [k,t] of Object.entries({sound:'Engine and warning sounds',speech:'Spoken announcements (browser voice)',snap:'VR snap turning',comfort:'Reduce camera roll',low:'Performance mode'})){
   const l=document.createElement('label'),a=document.createElement('input');a.type='checkbox';a.checked=options[k]
   a.onchange=()=>{options[k]=a.checked;store('prefs',options);resize();if(!options.speech||!options.sound)window.speechSynthesis?.cancel()}
   l.append(a,t);b.append(l)
  }
  btn('Controls',()=>dialog('help'))
  btn('Test console',()=>dialog('dev'))
 }else if(name==='dev'){
  if(!debug){
   const pass=document.createElement('input');pass.type='password';pass.maxLength=4;pass.inputMode='numeric';pass.placeholder='Four digits';b.append(pass)
   btn('Unlock for solo play',()=>{if(pass.value==='0911'){debug=true;dialog('dev')}else pass.value=''})
  }else if(!S||sock)note('Start a solo flight, then open Menu → Test console. Testing disables saves and scores for that run.')
  else{
   note('Running a test excludes this flight from the log and autosave.')
   function test(fn){return ()=>{S.debug=true;fn();closeSheet()}}
   btn('Approach',test(()=>Object.assign(S,{x:0,z:route(S).z+835,y:48,speed:44,power:.6,air:true,pitch:-.069,bank:0,yaw:0,gear:true,wheels:1})))
   btn('Full supplies',test(()=>{S.fuel=100;S.food=S.water=14;S.damage=0;S.issues=[]}))
   btn('Passenger call',test(()=>{S.passengers[0].need='Sandwich';S.passengers[0].calm=25}))
   for(const w of skies)btn(w,test(()=>S.weather=w))
   for(const k of Object.keys(jobs))btn(k,test(()=>event(S,k)))
  }
 }else if(name==='help'){
  b.innerHTML=htmlRows(controlInfo)
  note('For a first flight, select Training. Increase power, pitch up briefly at 30 m/s and use Level to steady the nose. Follow the mint marker. Touch down at 54 m/s or slower, with gear down, wings level and a descent under 8 m/s.')
  note('In the cabin, pick Sandwich or Water before selecting a passenger. With an empty hand you reassure them. Pick the tool shown by a fault, then press Use tool twice. You can also grip a tool from the rear rack.')
  note('In VR, point and press the trigger. X brings the menu in front of you. Select your mode and create or join a room before entering VR.')
 }else if(name==='log'){
  const ranking=results.filter(r=>r.mode==='Endless').sort((a,b)=>b.meters-a.meters).slice(0,5)
  const xp=results.reduce((p,r)=>p+Math.floor(r.meters/100)+r.landings*50,0)
  note(results.length+' flights   ·   '+xp+' XP   ·   '+results.reduce((n,r)=>n+r.landings,0)+' landings')
  if(read('tape',null))btn('Replay last flight',()=>playReplay(true),'primary')
  if(ranking.length)b.insertAdjacentHTML('beforeend','<h3>Endless · personal bests</h3>'+htmlRows(ranking.map((r,i)=>['#'+(i+1)+' '+planes[r.plane].name,(r.meters/1000).toFixed(2)+' km'])))
  const list=document.createElement('div');b.append(list)
  fetch('/scores').then(r=>r.json()).then(data=>{if(data.length)list.innerHTML='<h3>Endless · room scores</h3>'+htmlRows(data.map((r,i)=>['#'+(i+1)+' '+r.tag,(r.distance/1000).toFixed(2)+' km']))}).catch(()=>{})
  if(results.length)b.insertAdjacentHTML('beforeend','<h3>Recent flights</h3>'+htmlRows(results.slice(0,10).map(r=>[r.mode+' · '+r.grade,r.meters+' m'])))
  else note('Your completed flights and personal distance records will appear here.')
 }else{
  if(name==='end'){
   const r=S.report
   note(S.final==='Arrived'?r.title:S.final)
   b.innerHTML+=htmlRows([['Landing grade',r.grade],['Speed',r.speed+' m/s'],['Descent',r.sink+' m/s'],['Distance',(S.distance/1000).toFixed(2)+' km'],['Cabin calm',Math.round(S.calm)+'%']])
  }else if(name==='tools'){
   note('Holding '+(S.holds[who]||'nothing')+'   ·   '+S.food+' meals   ·   '+S.water+' drinks')
   for(const f of S.issues)note(f.id+'  →  '+jobs[f.id]+'  ('+f.progress+'/2)')
  }else if(name==='passengers')note('Select a passenger to use '+(S.holds[who]||'reassurance')+'. Panic at 0% is irreversible.')
  else if(room)note('Room '+room+(S.crew?'  ·  Crew connected':'  ·  Waiting for crew'))
  const list=actions(name)
  for(const [t,k] of list){
   if(k==='pause'&&pausedBySheet)continue
   btn(t,()=>menuAction(k),name==='end'&&k==='restart'?'primary':'')
  }
  if(name==='main'){btn('Settings',()=>dialog('settings'));btn('Controls',()=>dialog('help'));if(debug)btn('Test console',()=>dialog('dev'))}
 }
}
function closeSheet(){
 $('sheet').close();tab=''
 if(pausedBySheet&&S&&!sock)S.paused=false
 pausedBySheet=false;keys={}
}
$('close').onclick=closeSheet;$('sheet').oncancel=e=>{e.preventDefault();closeSheet()}
$('records').onclick=()=>dialog('log');$('prefs').onclick=()=>dialog('settings');$('help').onclick=()=>dialog('help')
$('pause').onclick=()=>menu('main')
function menu(k){
 if(!xr())return dialog(k)
 quick=k;quickStamp=''
 viewer.quaternion.copy(cam.quaternion)
 viewer.position.copy(cam.position).add(V(0,0,-1.14).applyQuaternion(viewer.quaternion))
}
function menuAction(k){
 if(['passengers','tools','switches','main'].includes(k))return menu(k)
 quick='';closeSheet()
 if(k==='more'||k==='less')k='power:'+clamp(S.power+(k==='more'?.15:-.15),0,1)
 if(k==='close')return
 command(k)
}
function drawMenu(){
 viewer.visible=!!quick&&xr()
 if(!viewer.visible)return
 quickActions=[...actions(quick),[quick==='main'?'Close':'Back',quick==='main'?'close':'main']]
 const tag=quick+JSON.stringify(quickActions)+S.holds[who]+S.issues.map(f=>f.id+f.progress)
 if(tag===quickStamp)return
 quickStamp=tag
 board.draw((c,w,h)=>{
  c.fillStyle='#0e2335';c.fillRect(0,0,w,h);c.fillStyle='#9ffadf';c.font='bold 40px sans-serif'
  c.fillText((S.final||quick).toUpperCase()+'   /   '+(S.holds[who]||'Crew'),34,56)
  const f=S.issues[0]
  c.fillStyle='#ffbf70';c.font='31px sans-serif'
  c.fillText(f?f.id+'  /  '+jobs[f.id]+'  '+f.progress+'/2':S.final?'Grade '+S.report.grade+'    '+Math.round(S.distance)+' m':room?'Room '+room:'X closes the menu',35,103)
  quickActions.forEach(([t],j)=>{
   const x=24+j%3*346,y=133+Math.floor(j/3)*106
   c.fillStyle='#25465d';c.fillRect(x,y,330,91);c.fillStyle='#f6faf4';c.font='bold 30px sans-serif'
   c.fillText(t,x+14,y+57,302)
  })
 })
}
function bar(){
 const sig=[role,who,S.air,S.final,!!replay,S.holds[who],S.gear,S.flaps,S.assist,S.belt,cart,third].join()
 if(cachedBar===sig)return
 cachedBar=sig;const el=$('bar');el.replaceChildren()
 let list=replay?[['Stop replay','stopReplay']]:S.final?actions('end'):role==='pilot'?
 [['Power −','less'],['Power +','more'],['Gear','gear'],['Flaps','flaps'],['Level','assist'],['Belts','belt'],['Cabin','station'],['Camera','camera']]:
 outdoors(role)?actions('main').filter(([,a])=>['board','buggy','rescue','camera'].includes(a)):
 [['Passengers','passengers'],['Tools','tools'],['Use tool','repair'],[role==='bay'?'Cabin':'Bay','bay'],...(who?[]:[['Pilot','station']]),S.air?['Glide','glide']:['Exit','exit']]
 for(const [t,k] of list){
  const elb=document.createElement('button');elb.textContent=t
  if(S[k]===true||k==='camera'&&third)elb.className='on'
  elb.onclick=()=>menuAction(k);el.append(elb)
 }
 show('thrust',role==='pilot');show('touch',!S.final&&!replay)
}
let axes=[0,0],padId=null,prev={},grab=null,snap=false
const buttons={KeyC:'station',KeyG:'gear',KeyL:'assist',KeyF:'flaps',KeyB:'belt',KeyV:'camera',KeyR:'repair',KeyI:'announce',KeyX:'exit',KeyP:'glide',KeyT:'tools',KeyH:'crewlist',KeyZ:'supply',KeyM:'quick'}
addEventListener('keydown',e=>{
 if(!S||$('sheet').open)return
 if(e.code==='Escape'&&!e.repeat){e.preventDefault();menu('main');return}
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 keys[e.code]=true
 if(!e.repeat&&buttons[e.code])command(buttons[e.code])
})
addEventListener('keyup',e=>keys[e.code]=false)
onblur=()=>{keys={};axes=[0,0];drag=null}
for(const b of $('thrust').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true}
 b.onlostpointercapture=()=>keys[b.dataset.key]=false
}
function pad(e){
 const b=$('pad').getBoundingClientRect()
 axes=[clamp((e.clientX-b.x-57)/42,-1,1),clamp((e.clientY-b.y-57)/42,-1,1)]
 $('pad').firstChild.style.transform='translate('+axes[0]*36+'px,'+axes[1]*36+'px)'
}
$('pad').onpointerdown=e=>{padId=e.pointerId;$('pad').setPointerCapture(padId);pad(e)}
$('pad').onpointermove=e=>{if(e.pointerId===padId)pad(e)}
$('pad').onlostpointercapture=()=>{axes=[0,0];padId=null;$('pad').firstChild.style.transform=''}
function hit(c,e){
 if(!S||!quick&&(third||replay||outdoors(role)||S.final))return
 if(c){
  c.getWorldQuaternion(quat);ray.set(c.getWorldPosition(V()),V(0,0,-1).applyQuaternion(quat))
 }else{
  pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);ray.setFromCamera(pointer,cam)
 }
 ray.far=quick?4:4.65
 return ray.intersectObjects(quick?[board]:inside.parts.filter(o=>{
  for(let a=o;a;a=a.parent)if(!a.visible)return false
  return true
 }),false)[0]
}
function pick(c,e,grip=false){
 if(!S)return
 const h=hit(c,e)
 if(quick){
  if(!h?.uv)return
  const x=h.uv.x*1080-24,y=(1-h.uv.y)*790-133
  if(x>=0&&y>=0&&x<1038&&x%346<330&&y%106<91){
   const a=quickActions[Math.floor(x/346)+Math.floor(y/106)*3]
   if(a)menuAction(a[1])
  }
  return
 }
 let k=h?.object.userData.key
 if(grip&&c){
  const pos=c.getWorldPosition(V())
  let near=.23
  for(const o of inside.parts)if(/^(yoke|throttle|tool:)/.test(o.userData.key)){
   const d=o.getWorldPosition(V()).distanceTo(pos)
   if(d<near){k=o.userData.key;near=d}
  }
  if(['yoke','throttle'].includes(k)&&role==='pilot'){
   grab={c,k,start:c.position.clone(),power:S.power};return
  }
  if(k?.startsWith('tool:'))grab={c,k}
 }
 if(k)command(k)
 else if(S.holds[who])command('repair')
}
const canvas=renderer.domElement
canvas.onpointerdown=e=>{
 if(!S||xr())return
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,yaw,pitch,changed:false}
}
canvas.onpointermove=e=>{
 if(!S||xr())return
 if(!drag){
  const k=hit(null,e)?.object.userData.key;canvas.style.cursor=k?'pointer':'grab'
  focus=k?.startsWith('person:')?S.passengers[+k.split(':')[1]]?.name||'':'';return
 }
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.abs(dx)+Math.abs(dy)>5)drag.changed=true
 if(!drag.changed)return
 yaw=drag.yaw-dx*.005;pitch=clamp(drag.pitch-dy*.005,-1.23,1.23)
}
canvas.onpointerup=e=>{if(drag&&!drag.changed)pick(null,e);drag=null}
canvas.onpointercancel=()=>drag=null
canvas.ondblclick=()=>{yaw=role==='cabin'?Math.PI:0;pitch=0}
for(const m of [board,visor]){m.renderOrder=200;m.material.depthTest=false;m.material.depthWrite=false;m.material.transparent=true}
const controls=[]
for(let j=0;j<2;j++){
 const c=renderer.xr.getController(j);rig.add(c);controls.push(c)
 c.addEventListener('connected',e=>c.userData.side=e.data.handedness)
 c.addEventListener('disconnected',()=>{c.userData.side=null})
 c.addEventListener('selectstart',()=>pick(c))
 c.addEventListener('squeezestart',()=>pick(c,null,true))
 c.addEventListener('squeezeend',()=>{if(grab?.c===c){if(grab.k.startsWith('tool:'))command('tool:');grab=null}})
 const line=new T.Line(new T.BufferGeometry().setFromPoints([V(),V(0,0,-1)]),new T.LineBasicMaterial({color:0x66f8db,transparent:true,opacity:.68}))
 line.renderOrder=201;line.material.depthTest=false;c.add(line);c.userData.line=line
 oval(c,0,0,.011,.046,.052,.079,0x274658)
}
$('xr').onclick=async ()=>{
 try{
  startSound()
  const session=await navigator.xr.requestSession('immersive-vr')
  session.addEventListener('end',()=>{
   quick='';prev={};grab=null;cam.position.set(0,0,0);cam.quaternion.identity();resize()
  })
  renderer.xr.setFramebufferScaleFactor(options.low?.72:.9)
  await renderer.xr.setSession(session)
  pitch=0;if(role==='pilot')yaw=0
 }catch(e){hint('VR needs a WebXR headset and HTTPS. '+e.message,6)}
}
if(navigator.xr)navigator.xr.isSessionSupported('immersive-vr').then(v=>show('xr',v)).catch(()=>show('xr',false))
else show('xr',false)
function input(dt){
 const k=code=>+!!keys[code]
 let x=k('KeyD')-k('KeyA')+axes[0],z=k('KeyS')-k('KeyW')+axes[1],
 turn=k('ArrowRight')-k('ArrowLeft'),upDown=k('ArrowUp')-k('ArrowDown'),power=k('KeyE')-k('KeyQ'),brake=!!keys.Space
 if(xr()){
  const now={}
  for(const src of renderer.xr.getSession().inputSources){
   const pad=src.gamepad;if(!pad)continue
   const left=src.handedness==='left',d=i=>{const v=pad.axes[i]??pad.axes[i-2]??0;return Math.abs(v)<.16?0:v}
   const push=i=>{const key=src.handedness+i;now[key]=pad.buttons[i]?.pressed;return now[key]&&!prev[key]}
   if(left){
    x=d(2);z=d(3);power=-z;brake=!quick&&!!pad.buttons[0]?.pressed
    if(push(4)){if(quick)quick='';else menu('main')}
    if(push(5))third=!third
   }else{
    turn=d(2);upDown=-d(3)
    if(push(4)&&!quick)command(S.final?'restart':'repair')
    if(push(5)){if(quick)quick='';else if(!who)command('station');else menu('passengers')}
   }
  }
  prev=now
  if(grab&&role==='pilot'){
   const v=grab.c.position.clone().sub(grab.start)
   if(grab.k==='yoke'){turn=clamp(v.x*7,-1,1);upDown=clamp(v.z*7,-1,1)}
   if(grab.k==='throttle')power=clamp((grab.power-v.z*3.4-S.power)*10,-1,1)
  }
 }
 if((quick||$('sheet').open||replay||S.paused)&&role!=='glide')return {}
 if(role==='pilot'){
  if(!xr()){turn+=x;upDown-=z}
  return {turn,pitch:upDown,power,brake}
 }
 if(xr()&&options.snap){
  if(!snap&&Math.abs(turn)>.72)yaw-=Math.sign(turn)*Math.PI/6
  snap=Math.abs(turn)>.44
 }else yaw-=turn*dt*1.82
 yaw=angle(yaw)
 const speed=(cart?16:role==='glide'?10:role==='ground'?5.8:2.72)*dt/Math.max(1,Math.hypot(x,z))
 if(role==='glide')z-=.72
 const a=local.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*speed,b=local.z+(z*Math.cos(yaw)-x*Math.sin(yaw))*speed
 if(role==='ground'){
  if(!obstacle(S,a,b,0,true)&&!ground(S,a,b).water){local.x=a;local.z=b}
 }else if(role==='glide'){
  local.x=a;local.z=b;local.y=Math.max(0,local.y-dt*5)
  if(!local.y){if(ground(S,a,b).water||obstacle(S,a,b,0,true)){const f=field(S,a,b);local.set(f.x+7,0,f.z);hint('Rescue pickup  /  '+f.name)}command('touch')}
 }else if(role==='bay'){
  local.x=clamp(a,2.63,4.14);local.z=clamp(b,-1.58,-.1)
 }else{
  local.x=clamp(a,-.75,.75);local.z=clamp(b,-7.28,inside.end-.95)
 }
 return {}
}
function network(cmd,ms){
 if(sock?.readyState!==1||ms-lastInput<48||replay)return
 lastInput=ms
 const head=[...cam.position.toArray(),cam.rotation.x,cam.rotation.y,cam.rotation.z]
 const hands=controls.map(c=>xr()&&c.visible?c.position.toArray():null)
 sock.send(JSON.stringify({type:'input',...cmd,pos:local.toArray(),yaw,head,hands,cart}))
}
function cockpitInfo(s){
 const nav=guidance(s),f=s.issues[0],active=s.passengers.find(q=>q.need)
 let text=nav.hint
 if(role==='cabin'||role==='bay')text=active?active.name+' needs '+active.need:'Walk toward the rear tool rack'
 if(s.mode==='Training'&&role==='pilot'&&!s.air&&!s.landings){
  text=s.speed<planes[s.plane].lift?(xr()?'Push left stick forward for power':matchMedia('(pointer:coarse)').matches?'Hold + for power':'Hold E to raise power'):(xr()?'Right stick up to climb':'Pitch up briefly to climb')
 }
 if(s.air&&role==='pilot'&&nav.d<1100&&Math.abs(nav.turn)<.45&&s.y>1){
  const projected=s.vy<-.25?s.y*s.speed*Math.cos(s.pitch)/-s.vy:Infinity
  text=!s.gear?'Lower gear':s.speed>54?'Reduce power  /  54 m/s max':s.vy< -8?'Raise nose  /  sink under 8':projected<nav.d-445?'Raise nose slightly':projected>nav.d+445?'Pitch down gently':'Touchdown in range'
 }
 if(s.elapsed<s.until)text=s.notice
 if(f)text=f.id+' • '+jobs[f.id]+' '+f.progress+'/2  |  '+(s.issues.length>1?'+'+(s.issues.length-1)+' more':text)
 if(role==='ground')text='Aircraft '+Math.round(Math.hypot(s.x-local.x,s.z-local.z))+' m  •  '+field(s,local.x,local.z).name
 if(role==='glide')text='Gliding  /  '+Math.round(local.y)+' m'
 if(s.rush)text='Cockpit emergency  /  '+Math.ceil(12-s.rush)+' s'
 if(s.paused)text='Flight paused'
 if(s.final&&role!=='ground')text=s.final+'   /   Grade '+s.report.grade+'   ·   '+Math.round(s.distance)+' m'
 if(replay)text='Replay   '+Math.floor(replay.time)+' s'
 if(performance.now()<until&&!s.final)text=status
 const head=(room?room+'  •  ':'')+(who?'CREW':s.mode.toUpperCase())+'   '+(s.crew?'2/2':room?'1/2':'')+'   '+(s.distance/1000).toFixed(1)+' km'
 const lower=outdoors(role)?'Ground crew':role==='pilot'?'ALT '+Math.round(s.y)+' m  SPD '+Math.round(s.speed)+'  PWR '+Math.round(s.power*100)+'%':'Holding '+(s.holds[who]||'nothing')+'  •  '+Math.round(s.temp)+'°'
 const calm='Calm '+Math.round(s.calm)+'%  •  '+s.weather+'  •  '+(s.issues.length?s.issues.length+' faults':s.belt?'Belts on':'Belts off')
 $('status').textContent=[head,lower,calm].join('\n')
 $('tip').textContent=focus&&!xr()&&!replay?focus+'  /  '+(s.holds[who]||'Talk'):text
 if(xr()){
  visor.draw((c,w,h)=>{
   c.fillStyle='#0d2336';c.fillRect(0,0,w,h);c.textAlign='center';c.font='bold 30px sans-serif'
   c.fillStyle='#89f6da';c.fillText(head+'   •   '+calm,w/2,40,1040)
   c.fillStyle='#fff';c.fillText(lower+'   •   X Menu',w/2,86,1040)
   c.fillStyle='#ffc477';c.fillText(text,w/2,132,1040)
  })
 }
}
function avatar(){
 const r=S.roles[1-who]
 remote.visible=!!(S.crew&&partner&&!replay)
 if(!remote.visible)return
 const pos=V(...partner.pos)
 remote.position.lerp(outdoors(r)?pos:pos.applyQuaternion(ship.quaternion).add(ship.position),.63)
 remote.quaternion.copy(outdoors(r)?new T.Quaternion():ship.quaternion).multiply(quat.setFromAxisAngle(up,partner.yaw))
 other.position.set(partner.head[0],r==='pilot'?-.27:0,partner.head[2])
 other.rotation.y=partner.head[4]
 otherChute.visible=r==='glide';otherCar.visible=partner.cart
 for(let i=0;i<2;i++){
  const v=partner.hands[i];otherHands[i].visible=!!v
  if(v)otherHands[i].position.set(v[0],v[1]+1.61,v[2])
 }
 const held=S.holds[1-who]
 if(held!==otherHeld){
  otherHeld=held;if(otherTool)drop(otherTool)
  otherTool=held?prop(remote,held):null
 }
 if(otherTool)otherTool.position.copy(otherHands[1].visible?otherHands[1].position:V(.32,1,-.38))
}
function draw(ms,dt){
 const ext=third||S.final&&!outdoors(role)||!!replay,worldRole=outdoors(role)
 const v=netState&&!replay?clamp((ms-received)/67,0,1):1
 if(netPrev&&netState&&!replay){
  for(const k of ['x','y','z','bank','pitch','yaw'])S[k]=netPrev[k]+(k==='yaw'?angle(netState[k]-netPrev[k]):netState[k]-netPrev[k])*v
 }
 ship.position.set(S.x,S.y+2.61,S.z)
 ship.rotation.set(S.pitch,S.yaw,S.bank,'YXZ')
 shadow.visible=S.y<235;shadow.position.set(S.x,.2,S.z);shadow.rotation.y=S.yaw
 shadow.scale.set(planes[S.plane].span*.29,1,planes[S.plane].length*.53);shadow.material.opacity=.3*clamp(1-S.y/235,0,1)
 model.gear.scale.y=Math.max(.01,S.wheels);model.gear.visible=S.wheels>.08
 model.visible=!!(ext||worldRole||role==='bay')
 inside.root.visible=!ext&&!worldRole
 if(inside.root.visible)inside.draw(S,role,S.elapsed)
 const portal=route(S)
 beacon.position.set(portal.x,0,portal.z);beacon.visible=!worldRole&&!replay&&!S.final&&guidance(S).d>160
 beacon.scale.setScalar(clamp(guidance(S).d/780,1,7))
 rig.scale.setScalar(1)
 cam.fov=68
 if(ext){
  const size=(worldRole&&!replay?(role==='glide'?12:6):planes[S.plane].length*(xr()?1.65:1.15))/Math.min(1,cam.aspect)
  const a=replay?replay.time*.39:worldRole?yaw-S.yaw:S.final?Math.min(impact,12)*.19+yaw:yaw
  const target=worldRole&&!replay?local.clone().add(V(0,role==='glide'?2.2:.88,0)):ship.position
  rig.position.set(Math.sin(a)*size,.34*size+pitch*size*.25,Math.cos(a)*size).applyAxisAngle(up,S.yaw).add(target)
  rig.position.y=Math.max(3,rig.position.y)
  rig.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(rig.position,target,up))
 }else if(worldRole){
  rig.position.copy(local);rig.position.y+=cart?1.31:1.61;rig.rotation.set(pitch,yaw,0,'YXZ')
 }else{
  rig.position.copy(local);rig.position.y=1.61;rig.position.applyQuaternion(ship.quaternion).add(ship.position)
  rig.rotation.set(S.pitch,S.yaw,S.bank*(options.comfort?.35:1),'YXZ')
  rig.quaternion.multiply(quat.setFromEuler(new T.Euler(pitch+(xr()?0:role==='pilot'?-.18:0),yaw,0,'YXZ')))
 }
 chute.visible=role==='glide'&&!ext;chute.position.y=-1.61
 car.visible=cart&&role==='ground'&&!replay;car.position.copy(local);car.rotation.y=yaw
 self.visible=worldRole&&ext&&!replay;ownCanopy.visible=role==='glide';ownRig.position.y=cart?-.16:0
 self.position.copy(local);self.rotation.y=yaw
 wingView.visible=inside.root.visible&&role!=='bay'
 wingView.scale.x=planes[S.plane].span/23
 ember.visible=broken(S,'Engine flare')&&!S.final
 if(ember.visible)ember.children.forEach((o,i)=>{
  const f=(ms*.0016+i*.183)%1
  o.position.set(planes[S.plane].span*.175+.48*Math.sin(i),.2+f,5*f-1)
  o.scale.setScalar(.66*(1-f))
 })
 smoke.visible=!!S.final&&S.final!=='Arrived'&&S.final!=='Cockpit emergency'&&!replay
 if(smoke.visible){
  smoke.position.copy(ship.position);smoke.rotation.y=S.yaw
  smoke.children.forEach((o,i)=>{
   const f=(impact*.18+i*.084)%1
   o.position.set(4.3+Math.sin(i)*f*4,1+f*21,f*5)
   o.scale.setScalar(Math.sin(f*Math.PI)*2.6)
  })
 }
 visor.visible=xr()&&!quick
 visor.position.set(0,role==='pilot'&&!ext?.51:-.46,-1.36);visor.rotation.x=role==='pilot'&&!ext?.28:-.25
 if(S.holds[who]!==oldTool){
  oldTool=S.holds[who];if(toolModel)drop(toolModel)
  toolModel=oldTool?prop(rig,oldTool):null
 }
 if(toolModel){
  const hand=grab?.c||controls.find(c=>c.userData.side==='right')
  if(xr()&&hand?.visible){toolModel.position.copy(hand.position);toolModel.quaternion.copy(hand.quaternion);toolModel.translateZ(-.18)}
  else{toolModel.position.set(.33,-.215,-.56);toolModel.rotation.set(.2,-.4,0)}
  toolModel.visible=!ext&&!quick
 }
 avatar()
 if(S.final)impact+=dt
 burst.visible=!!S.final&&S.final!=='Arrived'&&!replay&&impact<4&&S.final!=='Cockpit emergency'
 if(burst.visible){
  burst.position.copy(ship.position)
  burst.children.forEach((o,i)=>{
   const r=(1+impact*7)*(1+i%3*.23)
   o.position.set(Math.sin(i*6.44)*r,Math.sin(i*4)*r*.33+impact*4,Math.cos(i*6.44)*r)
   o.scale.setScalar(Math.max(.01,(4-impact)*.66))
  })
 }
 sparks.visible=S.flash>0
 if(sparks.visible){
  sparks.position.copy(ship.position);sparks.rotation.y=ms*.002
  sparks.children.forEach((o,i)=>{const r=7+(4-S.flash)*10;o.position.set(Math.cos(i)*r,Math.sin(i*3)*6,Math.sin(i)*r)})
 }
 sky(S,rig.position)
 if(inside.root.visible&&(!S.lights||broken(S,'Power cut'))){scene.children.find(c=>c.isHemisphereLight).intensity=.28}
 drawMenu()
 for(const c of controls){
  c.visible=xr()&&!!c.userData.side
  if(c.visible)c.userData.line.scale.z=hit(c)?.distance||1.8
 }
 if(ms>=tick){tick=ms+100;cockpitInfo(S);bar()}
}
function showroom(ms){
 const portrait=innerWidth<=740&&innerWidth<innerHeight
 const size=planes[choice].length*(choice===2?1.16:1.04)
 const a=-.93+Math.sin(ms*.00016)*.12
 const dist=size*(portrait?1.08:1.71)/Math.min(2,cam.aspect)
 ship.rotation.set(.055,0,-.095,'YXZ');model.visible=true;model.gear.visible=false
 rig.position.set(Math.sin(a)*dist,dist*(.27+Math.sin(ms*.00022)*.033),-Math.cos(a)*dist).add(ship.position)
 rig.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(rig.position,ship.position,up))
 rig.rotateY(portrait?0:Math.atan(.17*cam.aspect))
 rig.rotateX(portrait?-.305:-.044)
 sky(preview,rig.position,true)
 for(const g of [viewer,visor,otherChute,remote,chute,shadow,car,beacon,burst,sparks,ember,self,smoke,wingView,...controls])g.visible=false
 if(toolModel)toolModel.visible=false
}
function frame(ms){
 const dt=Math.min(.1,Math.max(0,(ms-last)*.001));last=ms
 if(S){
  if(roleNow()!==role)positionRole(roleNow())
  const cmd=input(dt)
  if(replay)playback(dt)
  else if(!sock){
   for(let t=dt;t>0;t-=1/60)step(S,Math.min(t,1/60),cmd)
   if(S.elapsed-lastSave>15)save()
  }
  if(S){
   if(roleNow()!==role)positionRole(roleNow())
   if(!replay){
    network(cmd,ms);capture()
    if(S.final&&!wasFinal){wasFinal=true;impact=0;record()}
    if(S.final&&impact>2.4&&!visibleEnd&&role!=='glide'){visibleEnd=true;if(xr())menu('main');else dialog('end')}
   }
   draw(ms,dt)
  }
 }else showroom(ms)
 audio(replay?null:S,options.sound,options.speech)
 renderer.render(scene,cam)
}
paintPreview();panel();document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&S&&!sock&&!S.final&&!replay){save();if(!S.paused&&!xr())menu('main')}
})
renderer.setAnimationLoop(frame)
