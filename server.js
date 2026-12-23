import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomInt} from 'node:crypto'
import {WebSocketServer} from './vendor/ws/wrapper.mjs'
import {step,action,newFlight,axis,clamp} from './public/sim.js'
const rooms=new Map(),board=[]
const server=http.createServer(async(req,res)=>{
 let path
 try{path=new URL(req.url,'http://localhost').pathname}catch{return res.writeHead(400).end()}
 res.setHeader('Cache-Control','no-store')
 if(path==='/health')return res.end('ok')
 if(path==='/scores'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(board))}
 if(!/^\/(?:[\w.-]+\.(?:html|js|css))?$/.test(path))return res.writeHead(404).end()
 try{
  const data=await readFile(new URL('./public'+(path==='/'?'/index.html':path),import.meta.url))
  res.setHeader('Content-Type',path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html')
  res.end(data)
 }catch{res.writeHead(404).end()}
})
const wss=new WebSocketServer({server,maxPayload:4096})
function send(c,m){if(c?.readyState===1&&c.bufferedAmount<90000)c.send(JSON.stringify(m))}
function cast(r,m){r.users.forEach(c=>send(c,m))}
function id(){
 let code=''
 do{code=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')}while(rooms.has(code))
 return code
}
function pose(m){
 const clean=(n,k)=>Number.isFinite(n)?clamp(n,-k,k):0
 const vec=(v,n,k)=>Array.from({length:n},(_,i)=>clean(v?.[i],k))
 return {pos:vec(m.pos,3,1e8),yaw:clean(m.yaw,7),head:vec(m.head,6,8),hands:[0,1].map(i=>Array.isArray(m.hands?.[i])?vec(m.hands[i],3,4):null),cart:!!m.cart}
}
function score(r){
 const s=r.s
 if(s.mode!=='Endless'||s.airtime<8||r.scored)return
 r.scored=true
 board.push({tag:r.tag,plane:s.plane,distance:Math.round(s.distance),landings:s.landings,seconds:Math.round(s.airtime)})
 board.sort((a,b)=>b.distance-a.distance);board.splice(10)
}
wss.on('connection',c=>{
 let room,who,limit=0,epoch=0
 c.alive=true;c.on('pong',()=>c.alive=true)
 const error=message=>send(c,{type:'error',message})
 c.on('message',buf=>{
  const now=Date.now()
  if(now-epoch>=1000){limit=0;epoch=now}
  if(++limit>90)return
  let m;try{m=JSON.parse(buf)}catch{return}
  if(!m||typeof m!=='object'||Array.isArray(m))return
  if(m.options!=null&&(typeof m.options!=='object'||Object.values(m.options).some(v=>v!==null&&typeof v==='object')))return
  if(m.type==='join'&&typeof m.code!=='string')return
  if(!room){
   if(m.type==='host'){
    if(rooms.size>=80)return error('All rooms in use')
    const code=id()
    room={code,tag:code.slice(0,2)+'-'+randomInt(100,999),s:newFlight(m.options||{}),users:[c,null],poses:[null,null],seq:0,cmd:{},last:0}
    rooms.set(code,room);who=0
   }else if(m.type==='join'){
    const r=rooms.get(String(m.code).toUpperCase())
    if(!r)return error('Room unavailable. Check the five characters.')
    if(r.users[1])return error('This aircraft has two players already.')
    room=r;who=1;r.users[1]=c;r.s.crew=true;r.s.roles[1]='cabin';r.s.holds[1]=''
   }else return
   send(c,{type:'ready',code:room.code,who,s:room.s});return
  }
  if(rooms.get(room.code)!==room)return
  if(m.type==='input'){
   room.poses[who]=pose(m)
   if(!who){room.cmd={turn:axis(m.turn),pitch:axis(m.pitch),power:axis(m.power),brake:!!m.brake};room.last=now}
  }
  if(m.type==='action'){
   if(m.a==='restart'&&!who){
    score(room)
    const old=room.s;room.s=newFlight({...old,long:old.gap===7200,count:old.passengers.length,night:old.clock<.15})
    room.s.crew=!!room.users[1];room.cmd={};room.scored=false;room.poses=[null,null];cast(room,{type:'restart',s:room.s})
   }else if(m.a==='board'){
    const v=room.poses[who]?.pos
    if(v&&Math.hypot(v[0]-room.s.x,v[2]-room.s.z)<27)action(room.s,who,m.a)
   }else action(room.s,who,m.a)
  }
 })
 c.on('close',()=>{
  if(!room||rooms.get(room.code)!==room)return
  if(!who){
   score(room);rooms.delete(room.code);send(room.users[1],{type:'end'});room.users[1]?.close()
  }else{
   room.users[1]=room.poses[1]=null;room.s.crew=false;room.s.holds[1]='';room.s.roles[1]='cabin'
  }
 })
})
setInterval(()=>{
 for(const r of rooms.values()){
  step(r.s,1/30,Date.now()-r.last<400?r.cmd:{})
  if(r.s.final)score(r)
  if(++r.seq%2===0)cast(r,{type:'state',s:r.s,poses:r.poses,seq:r.seq})
 }
},1000/30)
setInterval(()=>{for(const c of wss.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping()}}},20000)
server.listen(Number(process.env.PORT||10000),'0.0.0.0',()=>console.log('Land or Die ready'))
