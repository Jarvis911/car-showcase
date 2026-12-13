import {createCanvas,loadImage} from '@napi-rs/canvas'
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
for(const name of 'Sun Maximize Layers ChevronLeft ChevronRight Scan RotateCcw Rotate3d Box MoveHorizontal Gauge Disc3 CircleDot Fan CarFront Armchair Camera Plus ArrowLeft Expand Shrink'.split(' ')){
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
const swatches=[['#e3e4e8','#9fa2ab','#747881'],['#ffffff','#f7f7f6','#dbdbdb'],['#393a40','#16161b','#0b0c0f'],['#ff686c','#f40923','#ac0012'],['#ffe473','#ffc100','#de8000'],['#68afff','#186eeb','#063b8c']]
const X=i=>54+i*43
const paletteY=625
function markers(f){
 const t=(a,b)=>smooth((f-a)/(b-a))
 const stages=[[22,'wheel',1-t(21,27)+t(381,397)],[146,'hood',t(130,139)-t(146,151)],[236,'door',t(219,228)-t(236,242)]]
 for(const [at,target,opacity] of stages){
  const dt=f-at
  if(dt>=0&&dt<13)pulse(...pos(at,target),dt,14)
  if(opacity<.001)continue
  const pins=target==='wheel'?['wing','door','wheel']:['hood','door','wheel']
  for(const part of pins){
   let [x,y]=pos(f,part)
   const current=part===target&&f<300
   const k=current?t(at-8,at-2):0
   const r=13+2*k-3*(current?Math.exp(-.5*(dt+.5)**2):0)
   block(opacity*(current?1:.87),()=>{
    ctx.shadowColor='#0009';ctx.shadowBlur=11
    circle(x,y,r+4,'#ffffff55');ctx.shadowBlur=0
    circle(x,y,r,'#f9f9fb')
    block(k,()=>circle(x,y,r,'#e20024'))
    ctx.lineWidth=2;ctx.lineCap='round'
    ctx.strokeStyle=k>.5?'#fff':'#15171b'
    ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke()
   })
  }
 }
}
function center(f){
 const knots=[[0,1066],[20,1014],[46,962],[70,945],[100,989],[125,997],[146,1045],[173,1034],[192,1016],[205,1038],[229,1010],[260,982],[270,993],[286,1013],[307,1010],[323,1015],[343,1020],[366,1080],[401,1066]]
 const i=knots.findIndex(k=>k[0]>f)
 const [a,u]=knots[i-1],[b,v]=knots[i];return Math.round(mix(u,v,smooth((f-a)/(b-a))))
}
function ui(f){
 const t=(a,b)=>smooth((f-a)/(b-a)),win=(a,b,c,d)=>t(a,b)-t(c,d)
 const main=1-t(23,32)+win(88,97,145,154)+win(217,225,237,245)+t(358,374)
 block(main,()=>{
  ctx.save();ctx.shadowColor='black';ctx.shadowBlur=8
  icon('Layers',53,46,28);icon('Sun',957,46,25);icon('Maximize',1022,46,25)
  icon('Rotate3d',956,626,27);icon('Camera',1020,626,26);ctx.restore()
  for(let i=0;i<6;i++){
   const x=X(i),y=625
   const c=swatches[i],g=ctx.createLinearGradient(x-6,y-13,x+6,y+13)
   g.addColorStop(0,c[0]);g.addColorStop(.5,c[1]);g.addColorStop(1,c[2])
   circle(x,y,13,g);circle(x,y,13,'#ffffff55',1)
  }
  let p=meta(f).color
  for(const [a,b,at] of [[0,3,99],[3,4,112],[4,5,125]]){
    if(f>=at-4&&f<=at+1)p=mix(a,b,smooth((f-at+4)/4))
    pulse(X(b),625,f-at-1,17)
  }
  circle(X(p),625,17.5,'#fff',1.75)
  panel(540,625,169,46)
  icon('Box',540,625,25);icon('ChevronLeft',484,625,19);icon('ChevronRight',596,625,19)
 })
 markers(f)
 const act=(a,b,c,d,names,hits)=>block(win(a,b,c,d),()=>{
  panel(540,618,198,55)
  for(let i=0;i<3;i++){
   const x=540+63*(i-1),dt=f-hits[i]
   if(Number.isFinite(dt)){
    block(smooth((dt+4)/4)*(1-smooth(dt/6)),()=>circle(x,618,22,'#df0620'))
    pulse(x,618,dt,15)
   }
   icon(names[i],x,618,24)
  }
 })
 act(31,40,78,85,['RotateCcw',f>=49?'Shrink':'Expand','Disc3'],[77,49])
 act(151,159,172,179,['ArrowLeft','Fan','Scan'],[,,171])
 act(241,251,267,274,['ArrowLeft','CarFront','Armchair'],[,,266])
 act(284,290,297,305,['ArrowLeft','Rotate3d','Gauge'],[,,293])
}
async function compose(f){
 const t=(a,b)=>smooth((f-a)/(b-a)),win=(a,b,c,d)=>t(a,b)-t(c,d)
 const pick=({282:284,283:284,284:285,328:327,329:330,330:331,331:332,332:333,333:334})[f]??f
 const img=await loadImage(root+pick+'.jpg')
 const top=center(f)-337
 const s=scale(f),x=(1-s)*540,y=Math.round(center(f)-337.5/s),hh=Math.round(H/s);ctx.drawImage(img,0,y,W,hh,x,0,W*s,H);if(x>0){for(let k=0;k<2;k++){let g=ctx.createLinearGradient(k?W:0,0,k?W-x:x,0);g.addColorStop(0,"#05070b63");g.addColorStop(1,"#05070b00");ctx.drawImage(img,k?W-2:0,y,2,hh,k?W-x-1:0,0,x+1,H);ctx.fillStyle=g;ctx.fillRect(k?W-x-1:0,0,x+1,H)}}
 if([281,282,328,329].includes(f)){
  const alt=await loadImage(root+({281:284,282:281,328:330,329:327})[f]+'.jpg')
  block(.3,()=>ctx.drawImage(alt,0,top,W,H,0,0,W,H))
 }
 let blur=win(275,281,282,288)+win(323,328,329,336)
 if(blur>.01){
  for(let j=0;j<10;j++){
   let d=blur*(j-4)*.022
   block(.16*blur,()=>ctx.drawImage(img,0,top,W,H,-W*.5*d,-H*.5*d,W*(1+d),H*(1+d)))
  }
 }
 ui(f)
 fs.writeFileSync('/tmp/cinema/'+f+'.rgba',cv.data())
}
for(let f=0;f<400;f++){await compose(f);if(f%100===0)console.log(f)}
