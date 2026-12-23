import * as T from './three.js'
import {planes,chunk,hash,clamp,tile,route,broken} from './sim.js'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const group=(p,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);p?.add(a);return a}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,9),tube=new T.CylinderGeometry(1,1,1,16),cone=new T.ConeGeometry(1,1,8)
const palette=new Map()
function mat(c){
 if(c?.isMaterial)return c
 if(!palette.has(c))palette.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}))
 return palette.get(c)
}
export function mesh(p,geo,c,x,y,z,w=1,h=1,d=1){
 const o=new T.Mesh(geo,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
}
export const box=(p,x,y,z,w,h,d,c)=>mesh(p,cube,c,x,y,z,w,h,d)
export const oval=(p,x,y,z,w,h,d,c)=>mesh(p,sphere,c,x,y,z,w,h,d)
export const cyl=(p,x,y,z,r,h,c)=>mesh(p,tube,c,x,y,z,r,h,r)
const batchMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
// Bake rigid detail into a single draw. Keep switches and people independent.
export function bake(g){
 const pos=[],rgb=[],a=V()
 g.updateMatrixWorld(true)
 const inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{
  if(!o.isMesh)return
  const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),b=o.geometry,at=b.attributes.position,c=o.material.color
  for(let j=0;j<(b.index?.count??at.count);j++){
   a.fromBufferAttribute(at,b.index?b.index.getX(j):j).applyMatrix4(m)
   pos.push(a.x,a.y,a.z);rgb.push(c.r,c.g,c.b)
  }
  if(b.userData.temp)b.dispose()
 })
 g.clear()
 if(!pos.length)return g
 const b=new T.BufferGeometry()
 b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('color',new T.Float32BufferAttribute(rgb,3));b.computeVertexNormals()
 b.userData.baked=true;mesh(g,b,batchMat,0,0,0);return g
}
export function drop(g){
 g.traverse(o=>{if(o.geometry?.userData.baked||o.geometry?.userData.temp)o.geometry.dispose()
 if(o.material?.map?.isCanvasTexture){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}})
 g.removeFromParent()
}
export function screen(p,x,y,z,w,h,W=768,H=240){
 const cv=document.createElement('canvas');cv.width=W;cv.height=H
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const a=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}),x,y,z)
 a.draw=fn=>{fn(cv.getContext('2d'),W,H);map.needsUpdate=true}
 return a
}
export function plate(p,text,x,y,z,w,h,ink='#eaf9ff',bg='#183146'){
 const a=screen(p,x,y,z,w,h,512,128)
 a.draw((c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=ink;c.textAlign='center';c.font='bold '+Math.min(72,754/text.length)+'px sans-serif';c.fillText(text,W/2,86)})
 return a
}
function custom(p,v,idx,c){
 const g=new T.BufferGeometry();g.userData.temp=true;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
 return mesh(p,g,c,0,0,0)
}
function prism(p,points,h,c){
 const v=[],idx=[],n=points.length
 for(const y of [0,h])for(const [x,a,z] of points)v.push(x,a+y,z)
 for(let i=0;i<n;i++){
  const j=(i+1)%n;idx.push(i,j,i+n,j,j+n,i+n)
  if(i>0&&i<n-1)idx.push(0,i,i+1,n,n+i+1,n+i)
 }
 return custom(p,v,idx,c)
}
export const colors=[0xf8522b,0x00b7ad,0x5651de]
const dark=0x132839,glass=0x103049,white=0xfff7e6,steel=0x738599
export function airframe(p,s){
 const root=group(p),g=group(root),spec=planes[s.plane],jet=s.plane===2,small=!s.plane,L=spec.length/2,R=small?1.78:2.12,B=spec.span/2
 const trim=colors[s.paint],base=jet?0x263548:white,low=jet?0x162030:0xb7c7d0
 const stations=[[-1,.06,.79],[-.973,.48,.82],[-.918,.79,.92],[-.82,.96,1],[-.73,1,1],[.48,1,1],[.7,.82,1.16],[.88,.47,1.43],[1,.08,1.64]]
 const at=t=>{let i=stations.findIndex(a=>a[0]>=t);if(i<1)return stations[0];let a=stations[i-1],b=stations[i],f=(t-a[0])/(b[0]-a[0]);return [t,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]}
 function skin(t,theta,bump=0){
  const [,k,y]=at(t);return [(k*R+bump)*Math.sin(theta),y+(k*1.91+bump)*Math.cos(theta),t*L]
 }
 function patch(u,v,a,b,c,h=.014){
  custom(g,[...skin(u,a,h),...skin(u,b,h),...skin(v,b,h),...skin(v,a,h)],[0,1,2,0,2,3],c)
 }
 for(let i=1;i<stations.length;i++){
  const u=stations[i-1][0],v=stations[i][0]
  for(let j=-16;j<16;j++){
   const theta=j*Math.PI/16
   patch(u,v,theta,theta+Math.PI/16,Math.abs(j+.5)>10?low:base,0)
  }
  for(const d of [-1,1]){
   patch(u,v,d*1.64,d*1.79,trim,.022)
   patch(u,v,d*1.83,d*1.88,jet?white:dark,.025)
  }
 }
 for(const d of [-1,1]){
  for(const t of [-.969,-.932,-.895,-.858]){
   for(let j=0;j<6;j++)patch(t,t+.035,d*(.58+j*.148),d*(.58+(j+1)*.148),jet?0x4faac4:glass,.075)
  }
  for(let j=0;j<spec.rows*3;j++){
   const t=-.61+j*(1.08/(spec.rows*3))
   patch(t,t+.31/L,d*1.17,d*1.44,jet?0x6fb6cf:glass,.045)
  }
  for(const z of [-.69,.505]){
   patch(z,z+.069,d*.98,d*1.94,steel,.03);patch(z+.005,z+.064,d*1.01,d*1.91,base,.055);patch(z+.02,z+.048,d*1.16,d*1.37,glass,.072)
  }
  const lead=jet?-L*.72:-2.8,tip=jet?L*.6:L*.4
  prism(g,[[d*1,.1,lead],[d*B,1,tip],[d*B,1,tip+1.6],[d*(B*.5),.4,4.3],[d*1,.1,jet?8:3.6]],.31,jet?base:0xdbe5ea)
  prism(g,[[d*(B-.95),1,tip-.25],[d*B,1,tip],[d*B,1,tip+1.6],[d*(B-.95),1,tip+1.5]],.34,trim)
  box(g,d*B,1.62,tip+1,.15,1.65,1.45,trim).rotation.x=.35
  oval(g,d*B,1.08,tip,.15,.13,.2,d>0?0x26ffe5:0xff311b)
  if(!jet)prism(g,[[d*.24,1.77,L*.56],[d*B*.4,2.22,L*.87],[d*B*.4,2.22,L*.99],[d*.25,1.77,L*.82]],.19,base)
  const e=group(g,d*B*.35,jet?.96:-.36,jet?3:-1.1)
  box(e,0,.46,.38,.38,1.35,2.6,low)
  for(const [z,r,h,c] of [[0,.94,3.15,jet?dark:trim],[-1.55,.958,.23,low],[-1.68,.814,.055,dark],[1.79,.7,.52,steel],[2.12,.56,.35,dark]]){
   cyl(e,0,0,z,r,h,c).rotation.x=Math.PI/2
  }
  for(let i=0;i<13;i++){const j=i*Math.PI*2/13;box(e,Math.sin(j)*.45,Math.cos(j)*.45,-1.719,.06,.64,.04,steel).rotation.z=-j+.22}
  oval(e,0,0,-1.77,.22,.22,.24,low)
  const f=jet?4*d:0
  if(jet||d===1){
   prism(g,[[f,1.78,.39*L],[f+(jet?1.6*d:0),6,.81*L],[f+(jet?1.6*d:0),6,L*.96],[f,1.68,L*.89]],.02,trim)
   if(!jet){
    box(g,0,3.84,.77*L,.18,4.12,2.12,trim).rotation.x=.52
    for(const q of [-1,1])for(let n=0;n<3;n++)box(g,.106*q,4.27+n*.39,L*.77+n*.24,.038,.2,1.71-n*.32,white).rotation.x=-.28
   }
  }
 }
 oval(g,0,.79,-L,.18,.16,.18,dark)
 bake(g)
 const gear=group(root)
 for(const [x,z] of [[0,-L*.65],[-1.6,L*.17],[1.6,L*.17]]){
  cyl(gear,x,-1.18,z,.113,1.88,steel)
  for(const d of [-1,1]){
   cyl(gear,x+d*.21,-1.94,z,.47,.25,dark).rotation.z=Math.PI/2
   cyl(gear,x+d*.35,-1.94,z,.213,.055,low).rotation.z=Math.PI/2
  }
 }
 bake(gear);root.gear=gear
 return root
}
export function person(p,c,index=0,seated=false){
 const g=group(p),body=group(g),skin=[0xc37c50,0xf1bd91,0x8e5038,0xe6a570][index%4]
 const y=seated?.94:1.22
 oval(body,0,y,0,.255,.398,.18,c)
 oval(body,0,y+.47,0,.186,.224,.195,skin)
 oval(body,0,y+.584,.018,.202,.149,.204,[0x362820,0x191c28,0x653521,0xd8a15e][index%4])
 for(const d of [-1,1]){
  oval(body,.073*d,y+.478,-.18,.019,.024,.015,dark)
  box(body,.25*d,y-.06,-.043,.13,.416,.153,c).rotation.x=.36
  oval(body,.25*d,y-.28,-.142,.069,.102,.073,skin)
  if(seated)box(body,d*.12,.604,-.19,.19,.183,.53,dark)
  box(body,d*.115,seated?.33:.5,seated?-.41:0,.183,seated?.52:.87,.2,dark)
  box(body,d*.115,.08,seated?-.46:-.064,.19,.16,.32,0x192334)
 }
 box(body,0,y+.43,-.196,.082,.016,.015,0x9c5149)
 bake(body);return g
}
export function parachute(p){
 const g=group(p)
 for(let i=-4;i<=4;i++){
  const x=i*.76,y=4.25-.055*i*i
  oval(g,x,y,0,.69,.48,1.7,i%2?0xef5b38:0xffeabe)
  for(const d of [-1,1]){
   const a=V(x,y,d*1.12),b=V(Math.sign(x)*.32,1.13,0),dir=a.clone().sub(b)
   const m=box(g,...a.clone().lerp(b,.5).toArray(),.02,dir.length(),.02,dark)
   m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize())
  }
 }
 return bake(g)
}
function buildCell(p,s,i,k){
 const a=chunk(s,i,k),g=group(p,a.x,0,a.z)
 const ground={Ocean:0x249aa9,Alpine:0xbcd2cd,Forest:0x508875,Meadow:0x8eb36b,Port:0x83af78,City:0x818e84,Desert:0xd4ae74}
 const fixed=group(g)
 box(fixed,0,-3,0,tile,6,tile,ground[a.biome])
 if(a.water)for(let j=0;j<36;j++)box(fixed,hash(i+j,k,21)*1120-560,.05,hash(k-j,i,9)*1120-560,8+j*.4,.06,1,0x69bfc7)
 if(a.strip){
  const w=s.level>=3?31:46
  box(fixed,0,.045,0,w*2,.09,980,0x44505b)
  box(fixed,85,.025,93,183,.05,365,0x949da0)
  for(const d of [-1,1]){
   box(fixed,d*(w-2),.112,0,1,.036,980,white)
   for(let j=-12;j<=12;j++){
    box(fixed,d*(w+1),.34,j*39,.8,.59,.8,0xffd161)
    if(d===1)box(fixed,0,.14,j*37,1.2,.08,18,white)
   }
   for(let j=-3;j<=3;j++)box(fixed,j*6,.129,d*468,3.4,.044,25,white)
   for(let j=0;j<4;j++)box(fixed,d*13,.165,274+j*37,6,.07,18,white)
  }
  for(let i=0;i<7;i++)box(fixed,50+5*i,.15,156,3,.08,.8,0xffcc46)
 }
 if(a.urban||a.biome==='City')for(let b=-4;b<=4;b++){
  if(!a.strip||Math.abs(b)>=2)box(fixed,b*109,.28,0,22,.53,tile,0x465866)
  if(!a.strip)box(fixed,0,.32,(b+.5)*119,tile,.59,22,0x465866)
 }
 for(const {type,x:X,z:Z,h,w,d,t} of a.objects){
  const x=X-a.x,z=Z-a.z
  if(type==='hill'){
   mesh(fixed,cone,a.biome==='Desert'?0xc89163:0x547868,x,h/2,z,w/2,h,w/2)
   if(h>153)mesh(fixed,cone,0xe9f4ee,x,h*.85,z,w*.171,h*.33,w*.171)
  }else if(type==='tree'){
   mesh(fixed,cone,t>.58?0x25664f:0x3c7b57,x,h*.54,z,w*.63,h,w*.63)
  }else if(type==='hangar'||type==='terminal'){
   const c=type==='hangar'?0xd4d6ca:0x2f526a
   box(fixed,x,h,z,w,1,d,white);box(fixed,x+w/2,h/2,z,.85,h,d,c)
   for(const m of [-1,1]){
    box(fixed,x,h/2,z+m*d/2,w,h,1,c)
    box(fixed,x-w/2,h/2,z+m*(d/4+4),1,h,d/2-8,c)
    box(fixed,x-w/2-.6,h*.74,z+m*(d/4+4),.8,1.1,d/2-8,0xffb041)
    for(let n=1;n<=3;n++)box(fixed,x+2,1,z+m*(n*9),12,2,2,steel)
   }
  }else if(type==='tower'){
   cyl(fixed,x,h/2,z,4,h,0xece2ce);cyl(fixed,x,h-4,z,9,6,glass);cyl(fixed,x,h,z,9.6,1,0xfa7236)
  }else{
   box(fixed,x,h/2,z,w,h,d,[0xbccbd0,0x698799,0xf0dcc2,0x8faaa9][Math.floor(t*4)])
   box(fixed,x,h,z,w+.6,1,d+.6,dark)
   if(type==='towerblock'){
    box(fixed,x,h+2,z,w*.46,5,d*.35,steel)
    for(let n=1;n<=4;n++)box(fixed,x,h*n/5,z,w+.43,h*.095,d+.42,n===3&&t>.62?0xfbb470:0x365675)
   }
  }
 }
 bake(fixed);return g
}
export function world(scene){
 const cells=new Map(),sky=mesh(scene,new T.SphereGeometry(4100,36,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,uniforms:{day:{value:1},cloud:{value:0},gold:{value:0}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v; uniform float day,cloud,gold;
  void main(){vec3 p=normalize(v);float h=smoothstep(-.07,.53,p.y);
  vec3 sky=mix(vec3(.81,.937,.97),vec3(.035,.35,.70),pow(h,.55));
  sky=mix(sky,mix(vec3(1.,.52,.22),vec3(.12,.29,.60),sqrt(h)),gold*.88);
  sky=mix(sky,mix(vec3(.51,.59,.68),vec3(.08,.14,.24),h),cloud)*day+vec3(.006,.014,.049);
  float sun=dot(p,normalize(vec3(-.52,.24,-1.)));
  sky+=vec3(1.,.75,.38)*(pow(max(sun,0.),22.)*.17+smoothstep(.995,.996,sun))*day;
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
  }`}),0,0,0)
 const clouds=group(scene)
 const puff=new T.DodecahedronGeometry(1,0)
 for(let i=0;i<36;i++){
  const a=i*2.4,x=Math.sin(a)*(760+i*38),z=Math.cos(a)*(760+i*38),y=210+i%6*81
  for(let j=-2;j<=2;j++)mesh(clouds,puff,0xfff9f7,x+j*97,y+12*Math.cos(i+j*2),z+Math.sin(i*j)*50,140,40+(2-Math.abs(j))*26,102)
 }
 bake(clouds);puff.dispose()
 const fog=scene.fog=new T.Fog(0xc6e2e7,410,2310)
 const sun=new T.DirectionalLight(0xffeed6,2.1),hemi=new T.HemisphereLight(0xffffff,0xc1d7da,1.7)
 sun.position.set(-420,610,-370);scene.add(sun,hemi)
 const buf=new Float32Array(450*6),geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(buf,3))
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xd1eeff,transparent:true,opacity:.78}));rain.frustumCulled=false;scene.add(rain)
 let sig=''
 return (s,pos,preview=false)=>{
  const key=[s.seed,s.gap,s.level,s.city].join()
  if(sig!==key){for(const g of cells.values())drop(g);cells.clear();sig=key}
  const i=Math.round(pos.x/tile),k=Math.round(pos.z/tile)
  for(const [id,g] of cells)if(Math.abs(g.position.x/tile-i)>2||Math.abs(g.position.z/tile-k)>2){drop(g);cells.delete(id)}
  for(let a=i-2;a<=i+2;a++)for(let b=k-2;b<=k+2;b++){
   const id=a+'_'+b
   if(!cells.has(id))cells.set(id,buildCell(scene,s,a,b))
  }
  const day=clamp(1.3-Math.cos(s.clock*Math.PI*2)*1.23,.055,1),gold=preview?.53:clamp(1-Math.abs(day-.69)*3,0,1)
  const w=s.weather,cloud=['Rain','Hail','Storm','Snow','Fog'].includes(w)?.76:0
  sky.position.copy(pos);clouds.position.set(pos.x,0,pos.z)
  const u=sky.material.uniforms;u.day.value=day;u.cloud.value=cloud;u.gold.value=gold
  fog.color.set(cloud?0xb6c9d6:gold>.32?0xffdfba:0xc5e5ed).multiplyScalar(day)
  fog.far=w==='Fog'?590:cloud?1380:2450;fog.near=w==='Fog'?42:290
  sun.intensity=day*(2.06-cloud);hemi.intensity=day*1.68+.36
  rain.visible=!!cloud&&w!=='Fog'
  if(rain.visible){
   rain.position.copy(pos)
   const snow=w==='Snow',hail=w==='Hail'
   for(let j=0;j<450;j++){
    const b=j*6,y=9-((s.elapsed*(snow?2:19)+j*17.134)%20)
    buf[b]=Math.sin(j*3.83)*13;buf[b+1]=y;buf[b+2]=Math.sin(j*5.17)*13
    buf[b+3]=buf[b]+(snow||hail?.046:.12);buf[b+4]=y+(snow||hail?.09:.9);buf[b+5]=buf[b+2]
   }
   geo.attributes.position.needsUpdate=true
  }
 }
}
