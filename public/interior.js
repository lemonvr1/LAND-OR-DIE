import * as T from './three.js'
import {V,group,bake,box,cyl,oval,person,plate,screen,colors} from './art.js'
import {planes,broken,clamp,guidance,tools,jobs} from './sim.js'
const ink=0x112433,blue=0x26425a,rim=0x506b7c,cream=0xf7f0d9,orange=0xff652d
const key=(o,k)=>{o.userData.key=k;return o}
export function prop(p,name){
 const a=group(p)
 if(name==='Wrench'){
  box(a,0,0,0,.042,.042,.32,0x99adbf)
  for(const d of [-1,1])box(a,d*.043,0,-.158,.032,.045,.092,cream).rotation.y=-d*.19
  box(a,0,0,.09,.06,.06,.16,orange)
 }else if(name==='Sandwich'){
  for(let i=0;i<4;i++)box(a,0,i*.032,0,.21,.033,.178,[0xf6b854,0x62b74e,0xf07d50,0xffce78][i])
 }else if(['Foam','Coolant','Water','Cell'].includes(name)){
  cyl(a,0,0,0,.075,.26,name==='Foam'?0xdd4c21:0x579cd0);cyl(a,0,.15,0,.052,.053,ink);cyl(a,0,0,0,.078,.051,cream)
 }else{
  box(a,0,0,0,.23,.19,.14,orange);box(a,0,.01,-.072,.11,.09,.01,blue);box(a,0,.111,0,.09,.04,.05,rim)
 }
 return bake(a)
}
function gauges(a,s){
 const dark=broken(s,'Dark instruments')||broken(s,'Power cut'),nav=guidance(s)
 a.draw((c,w,h)=>{
  c.fillStyle='#071726';c.fillRect(0,0,w,h)
  function text(t,x,y,size=26,color='#eefcff',align='left'){
   c.textAlign=align;c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(t,x,y)
  }
  if(dark){text('BACKUP  /  USE BATTERY',34,64,40,'#ff9065');text('ALT '+Math.round(s.y)+'    SPD '+Math.round(s.speed),34,138,42);return}
  const warn='#ffad59',mint='#5ff7cf'
  c.save();c.translate(490,133);c.beginPath();c.arc(0,0,111,0,Math.PI*2);c.clip()
  c.rotate(-s.bank);c.translate(0,s.pitch*180)
  c.fillStyle='#2786bb';c.fillRect(-230,-230,460,230);c.fillStyle='#9a674e';c.fillRect(-230,0,460,230)
  c.fillStyle='white';for(let i=-3;i<=3;i++){const l=i===0?225:i%2?18:40;c.fillRect(-l,i*30,l*2,3)}
  c.restore();c.fillStyle='#ffe274';c.fillRect(422,131,46,7);c.fillRect(512,131,46,7);c.fillRect(486,126,8,15)
  text('AIR SPEED',24,41,25,mint);text(Math.round(s.speed)+' m/s',22,99,51)
  text('ALTITUDE',677,41,25,mint);text(Math.round(s.y)+' m',675,99,51)
  text('PWR '+Math.round(s.power*100)+'%   FUEL '+Math.round(s.fuel)+'%',24,159,27)
  text('GEAR '+(s.wheels>.95?'DOWN':s.wheels<.05?'UP':'MOVING'),24,207,27,s.wheels>.95?mint:warn)
  text('FLAPS '+(s.flaps?'ON':'OFF'),206,207,26)
  text('V/S '+s.vy.toFixed(1)+' m/s',676,159,27,s.vy< -8?warn:mint)
  text('ASSIST '+(s.assist&&!broken(s,'Assist fault')?'ON':'OFF'),676,207,27)
  c.fillStyle='#153047';c.fillRect(0,256,w,54)
  text((s.issues[0]?.id||nav.name).toUpperCase(),23,293,28,s.issues.length?warn:mint)
  text(Math.round(nav.d)+' m   '+(Math.abs(nav.turn)<.08?'AHEAD':(nav.turn>0?'LEFT ':'RIGHT ')+Math.round(Math.abs(nav.turn)*57.3)+'°'),978,293,28,'#ffffff','right')
 })
}
export function cabin(parent,s){
 const root=group(parent),g=group(root),acc=colors[s.paint],rows=planes[s.plane].rows,end=rows*1.47-3.8,W=2.08
 const parts=[],pass=[],bins=[],buttons=[],rack=[]
 const tag=(o,k)=>{parts.push(o);return key(o,k)}
 const sign=(txt,x,y,z,w,h,k,r=0)=>{const m=plate(root,txt,x,y,z,w,h);m.rotation.y=r;return tag(m,k)}
 box(g,0,-.09,(end-10)/2,W*2,.18,end+11,blue)
 box(g,0,2.81,(end-10)/2,W*2,.19,end+11,cream)
 box(g,0,.009,(end-5)/2,1.43,.014,end+5.8,0x344858)
 box(g,0,1.4,end+.42,W*2,2.84,.16,0xd8e0e3)
 for(const d of [-1,1]){
  box(g,d*W,.46,-7.55,.13,.92,5.1,blue)
  box(g,d*W,2.53,-7.55,.13,.7,5,blue)
  box(g,d*1.02,1.68,-9.55,.105,2.65,.15,ink).rotation.z=d*.33
  box(g,d*1.93,1.7,-8.02,.16,2.68,.13,ink)
  box(g,d*W,1.35,-5.37,.18,2.8,1.34,0xbfcdd3)
  box(g,d*.7,.024,(end-5)/2,.038,.011,end+5.4,acc)
  box(g,d*W,.55,(end-4.91)/2,.12,1.1,end+5.8,0xe7e9dc)
  box(g,d*W,2.43,(end-4.91)/2,.16,.82,end+5.8,0xced4cd)
  box(g,d*1.03,2.69,(end-4.91)/2,.11,.05,end+5.7,0xffefb6)
  box(g,d*W,1.61,end-.63,.16,1.09,2.04,cream)
  for(let j=0;j<rows;j++){
   const z=-3.75+j*1.47,x=d*1.34,i=j*2+(d>0?1:0)
   box(g,d*W,1.6,z-.73,.13,1.03,.58,0xe7e9dc)
   // Open window, framed in two layers
   for(const q of [-1,1]){
    box(g,d*W,1.6,z+q*.442,.21,1.04,.056,rim)
    box(g,d*W,1.6+q*.435,z,.21,.108,.84,0xc5d2d5)
   }
   box(g,d*1.76,2.31,z,.57,.48,1.43,cream)
   const bin=group(root,d*1.43,2.55,z)
   tag(box(bin,0,-.224,0,.07,.46,1.396,0xcbd4ce),'bin:'+i)
   box(bin,-d*.044,-.34,0,.02,.055,.31,ink)
   bins.push({bin,d,open:false})
   box(g,x,.29,z,.74,.47,.6,ink);box(g,x,.53,z,.9,.155,.76,blue)
   box(g,x,1,z+.392,.89,1.19,.16,blue);box(g,x,1.426,z+.284,.68,.337,.082,acc)
   for(const q of [-1,1])box(g,x+q*.43,.745,z,.068,.079,.69,rim)
   if(s.passengers[i]){
    const a=person(root,[0x18597f,0xe78441,0x51a9a0,0xb05250,0x8667ac][(i+s.seed)%5],i,true)
    a.position.set(x,0,z);a.traverse(o=>{if(o.isMesh)tag(o,'person:'+i)})
    const lamp=oval(root,d*.93,1.66,z,.08,.08,.08,0xffbe42)
    tag(lamp,'person:'+i)
    const belt=box(a,0,.78,-.173,.51,.067,.066,ink)
    pass.push({a,lamp,i,x,z,belt})
   }
  }
 }
 box(g,0,.51,-8.875,4.18,1,1.94,ink)
 box(g,0,1.055,-8.76,4.22,.19,1.24,blue)
 box(g,0,2.55,-9.21,4.3,.49,1.22,ink)
 box(g,0,1.12,-8.15,1.56,.543,.28,ink)
 const display=screen(root,0,1.117,-7.899,1.469,.453,1000,310);display.rotation.x=-.21
 const radar=screen(root,1.55,1.145,-7.779,.57,.503,320,280)
 const system=screen(root,-1.55,1.145,-7.779,.57,.503,320,280)
 const yoke=group(root,0,.838,-7.57)
 box(g,0,.81,-7.88,.091,.095,.6,rim)
 tag(box(yoke,0,0,0,.54,.056,.065,ink),'yoke')
 for(const d of [-1,1])tag(box(yoke,d*.25,.056,0,.061,.201,.077,ink),'yoke')
 box(yoke,0,0,.046,.105,.056,.03,acc)
 const throttle=group(root,.495,.869,-7.624)
 box(g,.495,.757,-7.725,.23,.148,.563,rim)
 tag(box(throttle,0,0,0,.072,.236,.05,ink),'throttle')
 tag(box(throttle,0,.118,0,.197,.074,.086,orange),'throttle')
 const wipe=box(root,-.76,1.19,-9.2,.026,1.22,.038,ink)
 for(const d of [-1,1])for(let i=0;i<3;i++){
  const [label,a]=[['GEAR','gear'],['FLAPS','flaps'],['LEVEL','assist'],['BELTS','belt'],['CALL','announce'],['WIPER','wiper']][i+(d===1?3:0)]
  const x=d*.99,y=1.29-i*.176
  box(g,x,y,-8,.373,.164,.14,rim)
  sign(label,x,y,-7.924,.337,.14,a)
  const led=box(root,x+d*.202,y,-7.918,.027,.092,.019,0x59f8b5);buttons.push([a,led])
  if(i===0)box(g,d*1.55,1.145,-7.875,.6,.53,.145,ink)
 }
 sign('CREW',-.491,.87,-7.68,.314,.127,'station')
 sign('CABIN',0,2.418,-8.587,.49,.135,'quick')
 const panel=screen(root,0,2.02,end+.318,2.96,.594);panel.rotation.y=Math.PI
 sign('USE TOOL',.74,1.51,end+.303,.75,.24,'repair',Math.PI)
 sign('BAY',-.36,1.51,end+.303,.7,.24,'bay',Math.PI)
 sign('EXIT',-1.16,1.51,end+.303,.64,.24,'exit',Math.PI)
 box(g,0,.704,end+.024,3.9,1.39,.57,blue)
 for(let j=0;j<tools.length;j++){
  const x=1.58-j%6*.633,y=1.18-Math.floor(j/6)*.48
  const a=prop(root,tools[j]);a.position.set(x,y,end-.32)
  a.traverse(o=>{if(o.isMesh)tag(o,'tool:'+tools[j])})
  sign(tools[j],x,y-.183,end-.318,.56,.135,'tool:'+tools[j],Math.PI)
  rack.push(a)
 }
 const cart=group(root,-.54,0,end-1.2)
 box(cart,0,.52,0,.46,.97,.71,0xb5c6cb);box(cart,0,1.021,0,.49,.057,.73,acc)
 for(let i=0;i<3;i++)box(cart,0,.35+i*.23,-.36,.38,.17,.02,blue)
 bake(cart);tag(cart.children[0],'cart')
 const red=group(root)
 for(const d of [-1,1])box(red,d*.69,2.64,(end-9)/2,.046,.078,end+9,0xff4e24)
 const bay=group(root,3.4,0,-1),b=group(bay)
 box(b,0,-.045,0,2.63,.11,3.12,rim);box(b,0,2.64,0,2.7,.17,3.2,blue)
 for(const d of [-1,1]){
  box(b,d*1.295,.49,0,.08,.98,3.1,ink)
  for(const k of [-1,1])box(b,d*1.28,1.3,k*1.51,.13,2.65,.13,orange)
 }
 box(b,0,.51,-1.14,2.62,1.09,.5,blue);bake(b)
 const use=plate(bay,'USE TOOL',0,1,-.878,1.1,.23);tag(use,'repair')
 tag(plate(bay,'RETURN',0,.65,-.876,.8,.22),'bay')
 const fire=group(bay,0,.44,-2)
 for(let i=0;i<10;i++)oval(fire,Math.sin(i*4)*.57,.46+i*.066,Math.cos(i*4)*.4,.23,.69,.24,i%2?0xfb5129:0xffc632)
 const cases=group(root);box(cases,0,.17,1,.38,.34,.64,orange);box(cases,0,.214,1,.393,.36,.079,ink)
 bake(g)
 let saved='',tick=-1
 function draw(s,role,time){
  const frame=Math.floor(time*10)
  if(frame!==tick){
   gauges(display,s);tick=frame
   radar.draw((c,w,h)=>{
    const n=guidance(s)
    c.fillStyle='#092034';c.fillRect(0,0,w,h)
    c.font='bold 24px monospace';c.fillStyle='#76ffe0';c.fillText('NAV   '+n.name,15,33)
    c.strokeStyle='#397786';c.lineWidth=2
    for(let j=1;j<4;j++){c.beginPath();c.arc(157,149,31*j,0,Math.PI*2);c.stroke()}
    c.beginPath();c.moveTo(157,48);c.lineTo(157,240);c.moveTo(60,149);c.lineTo(254,149);c.stroke()
    c.fillStyle='#fff';c.beginPath();c.moveTo(157,131);c.lineTo(171,167);c.lineTo(157,158);c.lineTo(143,167);c.fill()
    c.fillStyle='#ffb654';c.beginPath()
    const r=Math.min(92,n.d*.18)
    c.arc(157-r*Math.sin(n.turn),149-r*Math.cos(n.turn),9,0,2*Math.PI);c.fill()
    c.fillText(Math.round(n.d)+' m',15,269)
   })
   system.draw((c,w,h)=>{
    c.fillStyle='#092034';c.fillRect(0,0,w,h)
    c.fillStyle='#76ffe0';c.font='bold 26px monospace';c.fillText('CREW  /  '+Math.round(s.calm)+'%',19,39)
    for(const [j,x] of s.passengers.entries()){
     c.fillStyle=x.panic?'#ff6139':x.need?'#ffbc55':'#59ceb9';c.fillRect(22+j%2*46,67+Math.floor(j/2)*27,35,18)
    }
    c.fillStyle='#fff';c.font='bold 23px monospace';c.fillText(s.weather,128,82)
    c.fillText(Math.round(s.temp)+' °C',128,121);c.fillText(s.food+' meals',128,160)
    c.fillText(s.belt?'BELTS ON':'BELTS OFF',128,200)
    c.fillStyle='#ffbe70';c.fillText(s.issues.length+' faults',128,239)
   })
   const v=s.issues.map(f=>f.id+' • '+jobs[f.id]).join('  /  ')||'All systems clear'
   const info=v+s.food+s.water+Math.round(s.temp)+Math.round(s.calm)
   if(saved!==info){
    saved=info
    panel.draw((c,w,h)=>{
     c.fillStyle='#122839';c.fillRect(0,0,w,h);c.textAlign='center'
     c.fillStyle='#7aefd3';c.font='bold 36px sans-serif';c.fillText('CABIN   '+Math.round(s.calm)+'%     '+Math.round(s.temp)+'°     '+s.food+' meals   '+s.water+' drinks',w/2,69)
     c.font='bold 32px sans-serif';c.fillStyle='#ffbd71';c.fillText(v.split('  /  ')[0],w/2,141)
     c.fillStyle='#f7f9fc';c.font='27px sans-serif';c.fillText('Take a tool, then select USE TOOL twice',w/2,203)
    })
   }
  }
  for(const {a,i,lamp,x,z,belt} of pass){
   const q=s.passengers[i];if(!q)continue
   lamp.visible=!!q.need||q.calm<50;belt.visible=s.belt&&!q.panic
   a.position.set(q.panic?x*.25:x,q.panic?.25:.02*Math.sin(time*2+i),q.panic?z+(-5.7-z)*Math.min(1,s.rush/11):z)
   a.rotation.z=(q.need?.092:.018)*Math.sin(time*3+i)+s.wind*.072
  }
  bins.forEach(({bin,d},i)=>bin.rotation.z+=(((s.bins>>i)&1?-1.43*d:0)-bin.rotation.z)*.19)
  cart.position.z+=(s.cart?-4.5-cart.position.z:end-1.18-cart.position.z)*.058
  yoke.rotation.z=s.bank;yoke.position.z=-7.57+s.pitch*.18;throttle.position.z=-7.52-s.power*.32
  for(const [a,led] of buttons)led.visible=a==='announce'?s.pa>s.elapsed:!!s[a]
  wipe.rotation.z=s.wiper&&!broken(s,'Wiper jam')?Math.sin(time*4)*.64-.38:1.53
  red.visible=!!s.issues.length||s.rush>0
  fire.visible=broken(s,'Engine flare');fire.scale.y=.91+.22*Math.sin(20*time)
  cases.visible=broken(s,'Loose bags');cases.position.x=.355*Math.sin(time*2)
  bay.visible=role==='bay';rack.forEach((a,i)=>a.visible=!s.holds.includes(tools[i]))
 }
 return {root,end,draw,bins,parts}
}
