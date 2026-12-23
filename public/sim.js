// All measurements and rules in this module belong to the arcade game.
export const planes=[
 {name:'Kestrel 42',tag:'Regional',max:75,lift:24,rate:.84,rows:4,length:23,span:24},
 {name:'Meridian 73',tag:'Twin airliner',max:94,lift:29,rate:.59,rows:7,length:35,span:34},
 {name:'Blackwing',tag:'Experimental',max:132,lift:33,rate:1.04,rows:5,length:26,span:33}
]
export const modes=['Training','Easy','Medium','Hard','Nightmare','Endless','Free Flight','Custom Flight']
export const skies=['Clear','Rain','Hail','Fog','Snow','Storm','Crosswind']
export const jobs={
 'Engine fault':'Wrench','Gear jam':'Wrench','Assist fault':'Wrench','Stuck flaps':'Wrench',
 'Power cut':'Battery','Radio outage':'Battery','Dark instruments':'Battery','Galley outage':'Battery',
 'Heat surge':'Coolant','Frozen cabin':'Heater','Engine flare':'Foam','Fuel drain':'Cell',
 'Water spill':'Cloth','Loose bags':'Latch','Broken seat':'Wrench','Blocked vent':'Coolant',
 'Broken intercom':'Battery','Snack shortage':'Crate','Wiper jam':'Wrench','Broken light':'Battery'
}
export const tools=[...new Set(Object.values(jobs)),'Sandwich','Water']
const names=['Sora','Eli','Max','Lena','Ravi','Tess','Bo','Nina','Sky','Tao','Ari','Jules','Remy','Uma']
export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
export const axis=x=>Number.isFinite(x)?clamp(x,-1,1):0
export const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const hash=(x,z,s)=>{let a=Math.sin(x*127.1+z*311.7+s*97.3)*43758.5453;return a-Math.floor(a)}
const roll=s=>(s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0)/4294967296
export const tile=1200
export const fieldName=i=>['Sunbay','Pine Ridge','Aurora','Port Kito','Alpine','Lakeside','Silver Cape'][Math.abs(i)%7]
export function field(s,x=s.x,z=s.z){
 const i=Math.round(-z/s.gap),j=Math.round(x/4800)
 return {x:j*4800,z:-i*s.gap,i,j,name:fieldName(i),width:s.level>=3?31:46}
}
export function onStrip(s,x=s.x,z=s.z){
 const f=field(s,x,z)
 return Math.abs(x-f.x)<f.width && Math.abs(z-f.z)<490
}
export function chunk(s,i,k){
 const x=i*tile,z=k*tile,r=t=>hash(i+t,k-t,s.seed),a=field(s,x,z)
 const strip=x===a.x&&z===a.z,urban=strip&&(a.i!==0&&s.level>=3||s.city)
 const water=!strip&&i%4!==0&&r(3)<.22
 const biome=strip?'Port':water?'Ocean':['Forest','Alpine','Desert','Meadow','City'][Math.floor(r(0)*5)]
 const objects=[]
 function add(type,u,v,w,d,h,t=0){objects.push({type,x:x+u,z:z+v,w,d,h,t})}
 if(strip){
  add('terminal',137,38,68,148,14)
  add('hangar',137,202,82,77,25)
  add('tower',94,-74,13,13,37)
 }
 const town=urban||biome==='City'
 if(!water)for(let b=0;b<(town?95:27);b++){
  let u=r(b*4+7)*1100-550,v=r(b*4+8)*1100-550,y=r(b*4+9),j=r(b*4+10)
  if(town){u=(b%10-4.5)*109;v=(Math.floor(b/10)-4)*119}
  if(Math.abs(i%4)===0&&Math.abs(u)<(town?95:245))continue
  if(strip&&u>0&&u<270&&v>-140&&v<325)continue
  if(town)add('towerblock',u,v,29+y*39,34+j*33,22+j*j*(urban?196:112),y)
  else if(!strip&&y>.75)add('hill',u,v,134+j*183,134+j*183,58+j*170,y)
  else if(biome==='Forest'||j>.25)add('tree',u,v,9,9,8+y*20,j)
  else add('house',u,v,29,24,13+j*7,y)
 }
 return {x,z,strip,urban,biome,objects,water}
}
const caches=new WeakMap()
export function ground(s,x,z){
 let cache=caches.get(s)
 if(!cache){cache=new Map();caches.set(s,cache)}
 const i=Math.round(x/tile),k=Math.round(z/tile),key=i+','+k
 if(!cache.has(key)){if(cache.size>40)cache.clear();cache.set(key,chunk(s,i,k))}
 return cache.get(key)
}
export function obstacle(s,x,z,y,walking=false){
 const cell=ground(s,x,z),r=walking?.28:3
 for(const o of cell.objects){
  const a=Math.abs(o.x-x),b=Math.abs(o.z-z)
  if(a>o.w/2+r||b>o.d/2+r)continue
  if(o.type==='hill'){if(y+1<o.h*(1-2*Math.hypot(a,b)/o.w))return o;continue}
  if(walking&&(o.type==='terminal'||o.type==='hangar')){
   if(a<o.w/2-1&&b<o.d/2-1||x<o.x&&b<8)continue
  }
  if(y<o.h)return o
 }
}
export function newFlight(opt={}){
 const mode=modes.includes(opt.mode)?opt.mode:modes[0],custom=mode===modes[7],plane=[0,1,2].includes(opt.plane)?opt.plane:0
 const seed=(Number(opt.seed)>>>0)||1423,level=[0,1,2,3,4,2,0,2][modes.indexOf(mode)]
 const s={version:4,mode,level,plane,paint:[0,1,2].includes(opt.paint)?opt.paint:0,seed,rng:seed,
  city:custom&&!!opt.city,gap:tile*[2,3,4,5,6,4,3,custom&&opt.long?6:3][modes.indexOf(mode)],
  period:custom?clamp(Number(opt.period)||45,10,180):[0,53,35,24,16][level],
  weather:custom&&skies.includes(opt.weather)?opt.weather:level===3?'Rain':level===4?'Storm':'Clear',
  clock:opt.night?0:.37,cycle:mode!=='Training',elapsed:0,airtime:0,distance:0,
  x:0,y:0,z:416,yaw:0,pitch:0,bank:0,vy:0,speed:0,power:0,gear:true,wheels:1,assist:false,flaps:false,belt:false,lights:true,wiper:false,
  air:false,landings:0,damage:0,calm:100,food:14,water:14,temp:22,fuel:100,wind:0,windTime:0,
  next:0,nextSky:35,nextCall:17,nextBot:9,issues:[],passengers:[],rush:0,final:null,report:null,flash:0,
  notice:'',seq:0,until:0,pa:0,target:1,paused:false,door:false,bins:0,cart:0,holds:['',''],roles:['pilot','cabin'],crew:false,debug:false,combo:0}
 s.next=s.period*.72
 const count=planes[plane].rows*2
 for(let i=0;i<(custom?clamp(parseInt(opt.count)||count,1,count):count);i++){
  s.passengers.push({name:names[(i+seed%14)%14],kind:Math.floor(roll(s)*4),calm:91+Math.floor(roll(s)*10),need:'',due:0,panic:false})
 }
 return s
}
export function say(s,text,life=4){s.notice=text;s.seq++;s.until=s.elapsed+life}
export const broken=(s,id)=>s.issues.some(f=>f.id===id)
export const route=s=>({x:0,z:-s.gap*s.target,name:fieldName(s.target)})
export function guidance(s){
 const p=route(s),dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz)
 const turn=angle(Math.atan2(-dx,-dz)-s.yaw)
 let hint=!s.air?(s.speed>1&&s.landings&&!s.power?'Brake to stop':s.speed<planes[s.plane].lift?'Raise power to roll':'Pitch up to lift off'):
  Math.abs(turn)>.19?'Turn '+(turn>0?'left':'right'):d>1600?'Follow the runway beacon':
  !s.gear?'Lower gear':s.speed>54?'Slow to 54 or less':s.y>Math.max(12,d*.10)?'Descend gently':s.vy< -7?'Ease the descent':'Line up with the strip'
 return {d,turn,hint,name:p.name}
}
export function fail(s,reason){
 if(s.final)return
 s.final=reason;s.report={grade:'—',title:reason,speed:Math.round(s.speed),sink:Math.abs(s.vy).toFixed(1)}
 s.power=0;s.speed=0;s.vy=0;s.paused=false;say(s,reason,20)
}
export function event(s,id){
 if(!(Object.hasOwn(jobs,id))||broken(s,id))return
 s.issues.push({id,progress:0});s.damage=clamp(s.damage+5,0,100)
 if(id==='Snack shortage')s.food=0
 if(id==='Stuck flaps')s.flaps=true
 if(id==='Engine flare')s.damage+=4
 say(s,id+'  /  Use '+jobs[id],6)
}
export const grades=['S+','A','B','C','D']
function touchdown(s){
 const f=field(s),strip=onStrip(s)
 const cause=ground(s,s.x,s.z).water?'Water landing':s.wheels<.95?'Gear retracted':Math.abs(s.bank)>.36?'Uneven touchdown':s.vy< -8?'Hard landing':s.speed>54?'Too fast':!strip&&s.speed>39?'Rough terrain':''
 if(cause){fail(s,cause);return}
 s.landings++;s.air=false
 const hit=strip&&f.i===s.target&&f.j===0
 const quality=100-Math.abs(s.vy)*4-Math.abs(s.bank)*37-s.damage*.24-(100-s.calm)*.22-(strip?0:22)
 const grade=grades[quality>=93?0:quality>=82?1:quality>=70?2:quality>=55?3:4]
 const title=strip?f.name+' touchdown':'Field landing'
 s.report={grade,title,speed:Math.round(s.speed),sink:Math.abs(s.vy).toFixed(1)}
 s.pitch=s.bank=s.power=s.vy=0
 say(s,title+'  /  '+grade,7)
 if(hit){
  if(!['Endless','Free Flight'].includes(s.mode)){s.final='Arrived';s.speed=0}
  else {s.target++;s.combo++;say(s,'Grade '+grade+'   •   Next stop '+route(s).name,8)}
 }
}
function attend(s,i,kind){
 const p=s.passengers[i]
 if(!p||p.panic)return
 const food=kind==='Sandwich',water=kind==='Water'
 if(food||water){
  if(broken(s,'Galley outage'))return say(s,'Galley offline  /  Battery')
  const stock=food?'food':'water'
  if(!s[stock])return say(s,'Restock at an airport')
  s[stock]--
 }
 const match=p.need===kind||!p.need||kind==='Talk'&&p.need==='Help'
 if(match){p.need='';p.due=0}
 p.calm=Math.min(100,p.calm+(match?31:11))
 say(s,p.name+'  /  '+(p.need?'Needs '+p.need:'Reassured'),2)
}
function repair(s,tool){
 const issue=s.issues.find(q=>jobs[q.id]===tool)
 if(!issue)return say(s,s.issues.length?'Use '+jobs[s.issues[0].id]+' on '+s.issues[0].id:'Systems clear')
 if(++issue.progress<2)return say(s,tool+'  /  Use once more',2)
 s.issues.splice(s.issues.indexOf(issue),1)
 if(tool==='Coolant'||tool==='Heater')s.temp=22
 if(tool==='Crate')s.food=14
 if(tool==='Cell')s.fuel=Math.min(100,s.fuel+28)
 s.damage=Math.max(0,s.damage-6)
 say(s,issue.id+' cleared')
}
export function action(s,who,a){
 if(typeof a!=='string'||a.length>60)return
 const [key,arg]=a.split(':'),p=who===0,role=s.roles[who],captain=p&&role==='pilot',held=s.holds[who]
 if(key==='pause'&&p&&!s.final){s.paused=!s.paused;return}
 if(s.paused)return
 if(key==='bin'&&role==='cabin'&&Number.isInteger(+arg)&&+arg>=0&&+arg<14){s.bins^=(1<<+arg);return}
 if(key==='station'&&p&&['pilot','cabin','bay'].includes(role)){
  s.roles[who]=captain?'cabin':'pilot';s.holds[who]='';return
 }
 if(key==='bay'&&['bay','cabin'].includes(role)){s.roles[who]=role==='bay'?'cabin':'bay';return}
 if(key==='exit'&&['pilot','cabin','bay'].includes(role)&&s.y===0&&s.speed<1){
  s.roles[who]='ground';s.door=true;s.holds[who]='';return
 }
 if(key==='board'&&role==='ground'&&s.y===0&&s.speed<1){s.roles[who]='cabin';return}
 if(key==='glide'&&['pilot','cabin','bay'].includes(role)&&s.y>=10){s.roles[who]='glide';s.holds[who]='';return}
 if(key==='touch'&&role==='glide'){s.roles[who]='ground';return}
 if(s.final)return
 if(key==='supply'&&(!onStrip(s)||s.speed>=1||s.y>0||role==='glide'||role==='ground'))return say(s,'Park on the strip and board to restock')
 if(key==='supply'){
  s.food=s.water=14;s.damage=0;s.issues=[];s.fuel=100;s.temp=22;say(s,'Restocked at '+field(s).name);return
 }
 if(!['pilot','cabin','bay'].includes(role))return
 if(key==='tool'){s.holds[who]=tools.includes(arg)?arg:'';return}
 if(key==='repair')return repair(s,held)
 if(key==='person'&&Number.isInteger(+arg))return attend(s,+arg,['Sandwich','Water'].includes(held)?held:'Talk')
 if(key==='announce'&&s.pa<=s.elapsed){
  if(broken(s,'Broken intercom'))return say(s,'Intercom offline')
  s.pa=s.elapsed+12;for(const x of s.passengers)if(!x.panic)x.calm=Math.min(100,x.calm+7)
  say(s,'Cabin call  /  Please stay seated');return
 }
 if(key==='cart'){s.cart=s.cart?0:1;return}
 if(key==='light'){s.lights=!s.lights;return}
 if(!captain)return
 switch(key){
 case 'gear': if(!s.air||broken(s,'Gear jam'))return say(s,s.air?'Gear jam  /  Wrench':'Gear locked on ground')
  s.gear=!s.gear;break
 case 'flaps': if(!broken(s,'Stuck flaps'))s.flaps=!s.flaps;break
 case 'assist':s.assist=!s.assist;break
 case 'belt':s.belt=!s.belt;say(s,s.belt?'Please fasten seatbelts':'Seatbelt sign off',2);break
 case 'wiper':s.wiper=!s.wiper;break
 case 'temp':s.temp=clamp(s.temp+(arg==='up'?3:-3),-12,48);break
 case 'power':if(Number.isFinite(+arg))s.power=clamp(+arg,0,1);break
 case 'effect':if(s.plane===2)s.flash=4;break
 }
}
function cabinTick(s,dt){
 const t=s.elapsed,has=id=>broken(s,id)
 if(t>s.nextSky&&s.mode!=='Training'&&s.mode!=='Free Flight'&&s.mode!=='Custom Flight'){
  s.weather=skies[Math.floor(roll(s)*skies.length)];s.nextSky=t+27+roll(s)*24
  say(s,'Weather  /  '+s.weather)
 }
 if(s.period&&s.airtime>=s.next&&s.issues.length<(s.level===4?4:2)){
  const keys=Object.keys(jobs).filter(k=>!has(k));event(s,keys[Math.floor(roll(s)*keys.length)])
  s.next=s.airtime+Math.max(12,s.period*(.82+roll(s)*.36)/(s.mode==='Endless'?1+s.combo*.15:1))
 }
 if(s.period&&t>s.nextCall){
  let p=s.passengers[Math.floor(roll(s)*s.passengers.length)]
  if(!p.need&&!p.panic){p.need=['Sandwich','Water','Talk','Help'][p.kind];p.due=t+13;p.calm=Math.max(1,p.calm-9)}
  s.nextCall=t+12+roll(s)*14
 }
 s.temp=clamp(s.temp+dt*(has('Heat surge')?.48:has('Frozen cabin')?-.53:has('Blocked vent')?.34:(22-s.temp)*.035),-12,48)
 const stress=s.issues.length*.58+Math.max(0,Math.abs(s.temp-22)-5)*.06+(s.belt?.06:.6)*Math.abs(s.wind)+(Math.abs(s.bank)>.5?.5:0)
 const lone=!s.crew
 let total=0
 for(const p of s.passengers){
  if(p.panic){p.calm=0;continue}
  const worry=stress*(p.kind===2?1.28:1)+(p.need&&t>p.due?1.28:0)
  p.calm=clamp(p.calm+(worry>0?-worry:.14)*dt,0,100)
  if(!p.calm)p.panic=true
  total+=p.calm
 }
 s.calm=total/s.passengers.length
 if(s.passengers.some(p=>p.panic)){s.rush+=dt;if(s.rush>12)fail(s,'Cockpit emergency')}
 if(lone&&t>=s.nextBot){
  s.nextBot=t+6
  const i=s.passengers.findIndex(p=>!p.panic&&(p.need||p.calm<54))
  const urgent=s.issues.find(f=>['Engine flare','Fuel drain','Gear jam','Galley outage','Snack shortage'].includes(f.id))
  const task=urgent||s.issues[0]
  if(task&&(urgent||i<0||task.progress||s.passengers[i].calm>25)){repair(s,jobs[task.id])}
  else if(i>=0){const p=s.passengers[i];attend(s,i,(p.need==='Water'&&s.water||p.need==='Sandwich'&&s.food)?p.need:'Talk')}
 }
}
export function step(s,dt,cmd={}){
 if(s.paused||s.final)return
 s.elapsed+=dt;s.flash=Math.max(0,s.flash-dt)
 const helm=s.roles[0]==='pilot',stick=helm?axis(cmd.turn):0,lift=helm?axis(cmd.pitch):0
 const spec=planes[s.plane],assist=s.assist&&!broken(s,'Assist fault')
 if(s.cycle)s.clock=(s.clock+dt/750)%1
 s.wheels+=clamp((s.gear?1:0)-s.wheels,-dt,dt)
 s.power=clamp(s.power+dt*(helm?axis(cmd.power)*.48:0),0,1)
 if(!s.air&&(!helm||cmd.brake))s.power=0
 const vmax=spec.max*(s.flaps?.71:1)*(s.air&&s.gear?.94:1)*(broken(s,'Engine fault')?.66:1)
 const target=s.fuel>0?s.power*vmax*(1-s.damage*.004):0
 s.speed+=(target-s.speed)*Math.min(1,dt*(cmd.brake&&helm&&!s.air?2.5:s.air?.42:.55))
 if(s.speed<.13&&target===0)s.speed=0
 s.fuel=clamp(s.fuel-dt*(s.power*.11+(broken(s,'Fuel drain')?.76:0)),0,100)
 const rough={Storm:1,Hail:.68,Crosswind:1.2,Snow:.26,Rain:.17}[s.weather]||0
 s.wind=s.air?rough*(.54*Math.sin(s.elapsed*1.4)+.4*Math.sin(s.elapsed*.5)):0
 s.bank+=((s.air?-stick*.68-s.wind*(assist?.045:.14):0)-s.bank)*Math.min(1,dt*(assist?5:3.5))
 s.yaw=angle(s.yaw+(s.air?s.bank*spec.rate:-stick*.56*Math.min(1,s.speed/10))*dt)
 s.pitch=clamp(s.pitch+lift*dt*.42,-.46,.52)
 if(!lift&&assist)s.pitch*=Math.exp(-dt*1.65)
 if(!s.air){s.pitch=clamp(s.pitch,0,s.speed>spec.lift*.75?.23:0);if(s.speed>1)s.door=false}
 const min=spec.lift*(s.flaps?.78:1)
 const climb=Math.sin(s.pitch)*s.speed-Math.max(0,min-s.speed)*.84+s.wind*(assist?.32:1.2)
 s.vy+=(climb-s.vy)*Math.min(1,dt*3)
 if(!s.air&&s.speed>min&&s.pitch>.046){s.air=true;s.vy=Math.max(s.vy,1.4);s.report=null;say(s,'Airborne  /  '+route(s).name)}
 if(!s.air)s.vy=0
 const travel=s.speed*dt*Math.cos(s.pitch)
 s.x-=Math.sin(s.yaw)*travel-s.wind*dt*3;s.z-=Math.cos(s.yaw)*travel
 s.distance+=travel;s.y=Math.max(0,s.y+s.vy*dt)
 const hit=obstacle(s,s.x,s.z,s.y)
 if(hit){fail(s,hit.type==='hill'?'Mountain collision':'Obstacle collision');return}
 if(s.air){
  s.airtime+=dt
  if(!s.y){touchdown(s);return}
  cabinTick(s,dt)
  if(broken(s,'Engine flare'))s.damage+=dt*.58
  if(s.damage>=100)fail(s,'Hull lost')
 }else if(ground(s,s.x,s.z).water)fail(s,'Water landing')
}
