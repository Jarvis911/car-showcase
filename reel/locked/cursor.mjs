import {createCanvas,loadImage,Path2D,ImageData} from '@napi-rs/canvas'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {once} from "node:events"
const Lucide=createRequire(import.meta.url)('lucide')
const root=process.env.FROM||'/tmp/portrait/'
const dest=process.env.TO||'/tmp/proofs/'
fs.mkdirSync(dest,{recursive:true})
const W=1080,H=675
const cv=createCanvas(W,H),ctx=cv.getContext('2d')
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
const mix=(a,b,t)=>a+(b-a)*t
const meta=f=>JSON.parse(fs.readFileSync(root+f+'.json'))
const lift=f=>0
const scale=f=>1-.075*(1-smooth(f/14))-.115*(smooth((f-128)/14)-smooth((f-149)/9))-.12*(smooth((f-355)/10)-smooth((f-381)/18)*.375)
const pos=(f,part)=>{const [x,y]=meta(f).points[part];return [540+(x-.5)*1080*scale(f),337.5+(y*1920-center(f))*scale(f)]}
const symbols={}
for(const name of 'Sun Maximize Layers ChevronLeft ChevronRight Scan RotateCcw Rotate3d Box MoveHorizontal Gauge Disc3 CircleDot Fan CarFront Armchair Camera Plus ArrowLeft Expand Shrink Settings Cylinder Play Pause Car Wind ChevronUp ChevronDown MoveUp MoveDown Eye ScanLine'.split(' ')){
   let svg='<svg width="112" height="112" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg">'+Lucide[name].map(([el,attr])=>'<'+el+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
   symbols[name]=await loadImage(Buffer.from(svg))
}
function icon(name,x,y,size){ctx.drawImage(symbols[name],x-size/2,y-size/2,size,size)}
function circle(x,y,r,fill,width=0){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
 if(width){ctx.strokeStyle=fill;ctx.lineWidth=width;ctx.stroke()}
 else{ctx.fillStyle=fill;ctx.fill()}
}
function block(alpha,paint){
 if(alpha<.001)return
 ctx.save();ctx.globalAlpha*=Math.min(alpha,1);paint();ctx.restore()
}
function panel(x,y,w,h){
 const g=ctx.createLinearGradient(x,y-h/2,x,y+h/2)
 g.addColorStop(0,'#34363bde');g.addColorStop(1,'#1c1e23df')
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,h/2)
 ctx.fillStyle=g;ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='#ffffff35';ctx.stroke()
}
function pulse(x,y,dt,r=30){
 const p=smooth(dt/13)
 if(dt<0||p>=1)return
 block((1-p)*.83,()=>{
  circle(x,y,r+46*p,'#ffffff20')
  circle(x,y,r+46*p,'#fff',3.4-1.8*p)
 })
}
function center(f){
 const knots=[[0,1066],[20,1014],[46,962],[70,945],[100,989],[125,997],[146,1045],[173,1034],[192,1016],[205,1038],[229,1010],[260,982],[270,993],[286,1013],[307,1010],[323,1015],[343,1020],[366,1080],[401,1066]]
 const i=knots.findIndex(k=>k[0]>f)
 const [a,u]=knots[i-1],[b,v]=knots[i];return Math.round(mix(u,v,smooth((f-a)/(b-a))))
}
const out='/tmp/phone/ui/'
fs.mkdirSync(out,{recursive:true})
const keys=[
 [0,736,307],[9,678,349],[30,...pos(21,'wheel')],[33,...pos(22,'wheel')],[36,...pos(22,'wheel')],
 [50,494,566],[69,540,618],[79,540,618],[96,561,608],[111,604,618],[119,604,618],
 [133,665,601],[145,659,610],[162,604,618],[169,604,618],[186,477,618],[193,477,618],
 [220,183,625],[227,183,625],[241,226,625],[246,226,625],[260,269,625],[265,269,625],
 [291,...pos(145,'hood')],[294,...pos(146,'hood')],[297,...pos(146,'hood')],[312,667,505],[329,603,618],[337,603,618],
 [348,674,601],[363,658,592],[375,540,618],[381,540,618],[395,590,611],[408,540,618],[412,540,618],
 [425,478,618],[432,478,618],[450,469,532],[475,...pos(235,'door')],[479,...pos(236,'door')],[484,...pos(236,'door')],
 [500,517,500],[521,603,618],[528,603,618],[542,671,604],[563,603,618],[569,603,618],[584,644,612],
 [604,535,622],[611,483,620],[626,489,574],[645,533,456],[671,...pos(365,'wing')],[677,...pos(365,'wing')],[682,...pos(365,'wing')],
 [696,560,554],[707,603,618],[714,603,618],[728,527,615],[732,540,618],[738,540,618],[754,603,618],[759,603,618],[765,540,618],[768,540,618],[782,603,618],[788,603,618],[802,638,605],[819,603,618],[821,603,618],[829,477,618],[835,477,618],[850,690,531],[872,814,329],[885,792,285],[900,736,307]
]
const clicks=[33,74,114,165,191,224,243,263,294,332,377,408,425,479,524,565,611,679,709,732,756,765,783,820,829]
const arrow=new Path2D('M0 0 L0 28 L7.5 21 L13.4 33 L19 30 L13.3 19 L24 19 Z')
function pointer(n){
 const i=keys.findIndex(k=>k[0]>n),[a,x,y]=keys[i-1],[b,u,v]=keys[i]
 const p=smooth((n-a)/(b-a))
 const dt=clicks.reduce((prev,m)=>Math.abs(n-m)<Math.abs(prev)?n-m:prev,1000)
 let k=1-.23*Math.exp(-dt*dt/3.1)
 ctx.save()
 ctx.translate(mix(x,u,p),mix(y,v,p)-4*p*(1-p)*Math.min(36,Math.abs(x-u)*.23))
 ctx.scale(k,k)
 ctx.lineJoin='round';ctx.lineWidth=2.9;ctx.strokeStyle='#fffffff9';ctx.fillStyle='#0d0e10'
 ctx.shadowColor='#0007';ctx.shadowBlur=4;ctx.shadowOffsetY=1.7
 ctx.stroke(arrow);ctx.fill(arrow);ctx.restore()
}
function buttons(js,hits,n,a=1){
 block(a,()=>{
  panel(540,618,198,55)
  for(let i=0;i<3;i++){
   const x=477+i*63,dt=n-hits[i]
   if(Number.isFinite(dt)){
    block(smooth((dt+6)/5)*(1-smooth(dt/8)),()=>circle(x,618,21,'#de0929'))
    pulse(x,618,dt,15)
   }
   icon(js[i],x,618,24)
  }
 })
}
async function compose(n){
 let j=n<114?-1:n<189?n-114:n<377?-1:n<427?n-302:n<673?-1:n<848?n-548:-1
 const base=n-(n>=848?300:n>=427?125:n>=189?75:0)
 const t=(a,b)=>smooth((n-a)/(b-a))
 const file=j>=0?'/tmp/details/'+j+'.jpg':'/tmp/phone/base/'+base+'.rgba'
 let timeout=0
 while(!fs.existsSync(file)||(j>=0?!fs.existsSync('/tmp/details/'+j+'.json'):fs.statSync(file).size!==W*H*4)){
  if(timeout++>150)throw Error('Missing '+file)
  await new Promise(r=>setTimeout(r,350))
 }
 if(j>=0){
  ctx.drawImage(await loadImage(file),0,0,W,H)
  if(n<189) buttons(['RotateCcw','Shrink','Disc3'],[,,n<150?114:165],n)
  else if(n<427)buttons(['ArrowLeft','ScanLine','Fan'],[425,n<398?377:408],n,t(373,380))
  else if(n<717)buttons(['ArrowLeft','MoveDown','Car'],[,,709],n,t(682,690))
  else if(n<757)buttons(['ArrowLeft','Fan','Settings'],[,732,756],n)
  else if(n<828)buttons(['ArrowLeft',n>765?'Pause':'Play','Eye'],[829,765,n<810?783:820],n)
  else buttons(['ArrowLeft','Fan','Settings'],[829],n,1-t(834,847))
 }else{
  const buf=fs.readFileSync(file)
  ctx.putImageData(new ImageData(new Uint8ClampedArray(buf.buffer,buf.byteOffset,buf.length),W,H),0,0)
  if(n>=106&&n<114){ctx.fillStyle='#222427';ctx.beginPath();ctx.roundRect(441,590.5,198,55,27);ctx.fill();buttons(['RotateCcw','Shrink','Disc3'],[,,114],n)}
  if(n>=366&&n<377)buttons(['ArrowLeft','ScanLine','Fan'],[,377],n,t(366,374))
  if(n>=427&&n<439)buttons(['ArrowLeft','ScanLine','Fan'],[425],n,1-t(427,438))
  if(n>=599&&n<619)buttons(['ArrowLeft','Rotate3d','Gauge'],[611],n,t(599,607)-t(611,619))
 }
 if(n>=658&&n<=686){
  const [x,y]=pos(Math.min(365,Math.round((n-125)/1.5)),'wing')
  block(t(658,670)-t(679,684),()=>{
   circle(x,y,17,'#ffffff55');circle(x,y,13,n>=674?'#db0929':'#fff')
   ctx.lineWidth=2;ctx.strokeStyle=n>=674?'#fff':'#121212'
   ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke()
  })
  pulse(x,y,n-679,15)
 }
 pointer(n)
 fs.writeFileSync(out+n+'.tmp',cv.data());fs.renameSync(out+n+'.tmp',out+n+'.rgba')
}
let args=process.argv.slice(2).map(Number)
if(args.length)for(const n of args)await compose(n)
else for(let n=0;n<900;n++){await compose(n);if(n%75===0)console.log(n)}
