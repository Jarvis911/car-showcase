import {createCanvas,loadImage} from '@napi-rs/canvas'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {once} from "node:events"
const Lucide=createRequire(import.meta.url)('lucide')
const root=process.env.FROM||'/tmp/portrait/'
const dest=process.env.TO||'/tmp/proofs/'
fs.mkdirSync(dest,{recursive:true})
const W=1080,H=1920
const cv=createCanvas(W,H),ctx=cv.getContext('2d')
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
const mix=(a,b,t)=>a+(b-a)*t
const meta=f=>JSON.parse(fs.readFileSync(root+f+'.json'))
const lift=f=>Math.round(116*(1-smooth((f-150)/31)+smooth((f-211)/15)-smooth((f-242)/27)+smooth((f-337)/22)))
const pos=(f,part)=>{const [x,y]=meta(f).points[part];return [x*W,y*H-lift(f)]}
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
  circle(x,y,r+83*p,'#ffffff20')
  circle(x,y,r+83*p,'#fff',3.4-1.8*p)
 })
}
const swatches=[['#e3e4e8','#9fa2ab','#747881'],['#ffffff','#f7f7f6','#dbdbdb'],['#393a40','#16161b','#0b0c0f'],['#ff686c','#f40923','#ac0012'],['#ffe473','#ffc100','#de8000'],['#68afff','#186eeb','#063b8c']]
const X=i=>540+(i-2.5)*107
const paletteY=1414
function controls(f,color,opacity){
 if(opacity<.001)return
 block(opacity,()=>{
  ctx.translate(0,26*(1-opacity))
  for(let i=0;i<6;i++){
   let x=X(i),y=paletteY
   const c=swatches[i],g=ctx.createLinearGradient(x-17,y-33,x+21,y+32)
   g.addColorStop(0,c[0]);g.addColorStop(.5,c[1]);g.addColorStop(1,c[2])
   circle(x,y,33,g);circle(x,y,33,'#ffffff38',1.55)
  }
  let p=color
  for(const [a,b,at] of [[0,3,99],[3,4,112],[4,5,125]]){
    if(f>=at-4&&f<=at+1)p=mix(a,b,smooth((f-at+4)/4))
    pulse(X(b),paletteY,f-at-1,43)
  }
  circle(X(p),paletteY,43,'#f5f5f6',3.6)
  panel(540,1560,346,98)
  icon('Box',540,1560,53);icon('ChevronLeft',425,1560,43);icon('ChevronRight',655,1560,43)
  icon('Rotate3d',273,1560,52);icon('Camera',807,1560,47)
 })
}
function markers(f){
 const t=(a,b)=>smooth((f-a)/(b-a))
 const stages=[[22,'wheel',1-t(21,27)+t(381,397)],[146,'hood',t(130,139)-t(146,151)],[236,'door',t(219,228)-t(236,242)]]
 for(const [at,target,opacity] of stages){
  const dt=f-at
  if(dt>=0&&dt<13)pulse(...pos(at,target),dt,24)
  if(opacity<.001)continue
  const pins=target==='wheel'?['wing','door','wheel']:['hood','door','wheel']
  for(const part of pins){
   let [x,y]=pos(f,part)
   const current=part===target&&f<300
   const k=current?t(at-8,at-2):0
   const r=22+3*k-5*(current?Math.exp(-.5*(dt+.5)**2):0)
   block(opacity*(current?1:.87),()=>{
    ctx.shadowColor='#0009';ctx.shadowBlur=11
    circle(x,y,r+7,'#ffffff55');ctx.shadowBlur=0
    circle(x,y,r,'#f9f9fb')
    block(k,()=>circle(x,y,r,'#e20024'))
    ctx.lineWidth=3;ctx.lineCap='round'
    ctx.strokeStyle=k>.5?'#fff':'#15171b'
    ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.moveTo(x,y-9);ctx.lineTo(x,y+9);ctx.stroke()
   })
  }
 }
}
function overlays(f){
 const t=(a,b)=>smooth((f-a)/(b-a)),win=(a,b,c,d)=>t(a,b)-t(c,d)
 const main=1-t(23,32)+win(88,97,146,154)+win(215,225,238,246)+t(359,374)
 controls(f,meta(f).color,main)
 const tools=1-win(155,172,214,221)-win(250,266,345,363)
 block(tools,()=>{
  icon('Layers',117,229,53);icon('Sun',829,229,49);icon('Maximize',962,229,45)
 })
 markers(f)
 const action=(f0,f1,f2,f3,names,taps)=>{
  const a=win(f0,f1,f2,f3)
  block(a,()=>{
   const y=1514+(1-a)*18
   panel(540,y,392,104)
   for(let i=0;i<3;i++){
    const x=540+126*(i-1)
    const dt=f-taps[i]
    if(Number.isFinite(dt)){
      const active=smooth((dt+4)/4)*(1-smooth(dt/7))
      block(active,()=>circle(x,y,44,'#e30a26'))
      pulse(x,y,dt,33)
    }
    icon(names[i],x,y,47)
   }
  })
 }
 action(31,40,78,85,['RotateCcw',f>=49?'Shrink':'Expand','Disc3'],[77,49])
 action(151,159,172,179,['ArrowLeft','Fan','Scan'],[,,171])
 action(241,251,267,274,['ArrowLeft','CarFront','Armchair'],[,,266])
 action(284,290,297,305,['ArrowLeft','Rotate3d','Gauge'],[,,293])
}
const blurCanvas=createCanvas(270,480),b=blurCanvas.getContext('2d')
function bloom(img){
 b.drawImage(img,0,0,270,480)
 let a=b.getImageData(0,0,270,480),pix=a.data
 for(let i=0;i<pix.length;i+=4){
   const r=pix[i],g=pix[i+1],bl=pix[i+2]
   const spec=smooth((g-146)/100)
   const led=smooth((r-100)/85)*smooth((r-g-49)/77)
   pix[i]=r*Math.max(spec*.75,led)
   pix[i+1]=g*spec*.78
   pix[i+2]=bl*spec*.87
 }
 b.putImageData(a,0,0)
 ctx.save()
 ctx.globalCompositeOperation='screen'
 ctx.filter='blur(19px)';ctx.globalAlpha=.26;ctx.drawImage(blurCanvas,0,0,W,H)
 ctx.restore()
}
async function frame(f,proof){
 const t=(a,b)=>smooth((f-a)/(b-a)),win=(a,b,c,d)=>t(a,b)-t(c,d)
 let map={282:284,283:284,284:285,328:327,329:330,330:331,331:332,332:333,333:334}
 const pick=map[f]??f
 const img=await loadImage(root+pick+'.jpg')
 ctx.fillStyle="#050608";ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(0,-lift(f));ctx.drawImage(img,0,0);bloom(img);ctx.restore()
 if([281,282,328,329].includes(f)){
  const alt=await loadImage(root+({281:284,282:281,328:330,329:327})[f]+'.jpg')
  block(.26,()=>ctx.drawImage(alt,0,0))
 }
 let blur=win(275,281,282,288)+win(323,328,329,336)
 if(blur>.01){
   ctx.save()
   for(let j=0;j<12;j++){
    let d=blur*(j-5)*.022
    ctx.globalAlpha=.14*blur
    ctx.drawImage(img,-W*.5*d,-H*.5*d,W*(1+d),H*(1+d))
   }
   ctx.restore()
 }
 overlays(f)
 if(proof)fs.writeFileSync(dest+f+'.jpg',cv.toBuffer('image/jpeg',96))
 else{
  const buf=Buffer.from(cv.data())
  if(!process.stdout.write(buf))await once(process.stdout,"drain")
 }
}
let args=process.argv.slice(2).map(Number)
if(args.length)for(const f of args)await frame(f,true)
else for(let f=0;f<Number(process.env.FRAMES||400);f++){
 for(const j of [f,Math.min(399,f+1),Math.min(399,f+2),Math.min(399,f+3)])while(!fs.existsSync(root+j+".json"))await new Promise(resolve=>setTimeout(resolve,750))
 await frame(f,false)
 if(f%50===0)console.error('Composited',f)
}
