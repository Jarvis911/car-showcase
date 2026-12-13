import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
import fs from 'node:fs'
const base='/tmp/shots/'
const folder=process.argv[2]||'/tmp/screens/'
fs.mkdirSync(folder,{recursive:true})
const cv=createCanvas(1080,675), ctx=cv.getContext('2d')
const hud={}
for(const s of ['0R','0S','3S','4S','5F','3F'])hud[s]=await loadImage('hud'+s+'.png')
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const meta=f=>JSON.parse(fs.readFileSync(base+f+'.json'))
function pin(f,key){let [x,y]=meta(f).points[key];return [x*1080,y*675]}
const keys=[
 [0,766,395],[5,721,435],[20,...pin(21,'wheel')],[23,...pin(22,'wheel')],
 [32,488,531],[44,540,615],[52,540,615],[64,555,627],[75,397,615],[79,396,615],
 [96,211,628],[101,211,628],[110,251,628],[114,251,628],[123,291,628],[126,291,628],
 [144,...pin(146,'hood')],[147,...pin(146,'hood')],[158,667,502],[169,612,615],[173,612,615],[184,704,562],[198,659,488],[207,616,485],[224,444,409],[235,...pin(236,'door')],[239,...pin(237,'door')],[255,658,553],[263,682,615],[269,682,615],[280,656,595],[291,682,615],[296,682,615],
 [318,712,543],[335,761,390],[344,632,369],[354,496,364],[366,544,394],[385,715,399],[400,766,395]
]
let clicks=[22,49,77,99,112,125,146,171,236,266,293]
const text=(s,x,y,size=17,color='#19191f',weight='bold')=>{ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Liberation Sans"';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y)}
function circle(x,y,r,c,w=0){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(w){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
const path=new Path2D('M0 0 L1 30 L9 23 L15 36 L21 33 L15 21 L26 21 Z')
function cursor(f){
 const idx=keys.findIndex(k=>k[0]>f),[a,x,y]=keys[idx-1],[b,u,v]=keys[idx]
 let k=smooth((f-a)/(b-a)),px=x+(u-x)*k,py=y+(v-y)*k-4*k*(1-k)*Math.min(33,Math.abs(x-u)*.17)
 const hit=clicks.reduce((h,v)=>Math.abs(v-f)<Math.abs(h-f)?v:h)
 let p=f-hit
 ctx.save()
 let t=(a,b)=>smooth((f-a)/(b-a))
 ctx.globalAlpha=1-t(54,60)+t(64,69)-t(175,183)+t(212,223)-t(270,274)+t(284,289)-t(299,304)+t(364,376)
 ctx.translate(px,py)
 if(p>=0&&p<10){ctx.save();ctx.globalAlpha*=1-p/10;circle(0,0,10+p*3.3,'#ff103d',3.8-p*.24);ctx.restore()}
 ctx.lineJoin='round';ctx.shadowColor='#0007';ctx.shadowBlur=4;ctx.shadowOffsetY=1.5;ctx.strokeStyle='white';ctx.lineWidth=4;ctx.fillStyle='black'
 let sc=.91-.27*Math.exp(-p*p/4)
 ctx.scale(sc,sc);ctx.stroke(path);ctx.fill(path);ctx.restore()
 return [px,py,Math.exp(-p*p/4)]
}
function row(f,labels,alpha){
 if(alpha<=0)return
 ctx.save()
 ctx.globalAlpha=alpha
 let spacing=143
 for(let [i,s] of labels.entries()){
  let x=540+(i-(labels.length-1)/2)*spacing
  ctx.shadowColor='#0003';ctx.shadowBlur=9;ctx.shadowOffsetY=3
  ctx.fillStyle=i===0?'#16161a':'#fffffff5'
  ctx.beginPath();ctx.roundRect(x-68,593,136,44,23);ctx.fill();ctx.shadowColor='transparent'
  text(s,x,616,16,i===0?'white':'#16161a')
 }
 ctx.restore()
}
const canvas2=createCanvas(1080,138),o=canvas2.getContext('2d')
for(const [name,label,size] of [['hook','This is a WEBSITE.',58],['link','gt3-rs-studio.vercel.app',49]]){
 o.clearRect(0,0,1080,138)
 o.textAlign='center';o.textBaseline='middle';o.font='bold '+size+'px "Liberation Sans"'
 o.fillStyle='white';o.shadowColor='#000e';o.shadowBlur=9;o.shadowOffsetY=3
 o.lineWidth=3.4;o.strokeStyle='#0008';o.strokeText(label,540,69);o.fillText(label,540,69)
 fs.writeFileSync(name+'.raw',Buffer.from(o.getImageData(0,0,1080,138).data))
}
const data=[]
for(let f=0;f<400;f++){
 if(!fs.existsSync(base+Math.min(f+6,399)+".json")){await new Promise(r=>setTimeout(r,1000));f--;continue}
 const t=(a,b)=>smooth((f-a)/(b-a)),win=(a,b,c,d)=>t(a,b)-t(c,d)
 let shot=f
 const remap={278:278,279:279,280:280,281:281,282:284,283:284,284:285,285:285,328:327,329:330,330:331,331:332,332:333,333:334}
 if(remap[f])shot=remap[f]
 const img=await loadImage(base+shot+'.jpg')
 ctx.drawImage(img,0,0)
 if([281,282,328,329].includes(f)){const alt=await loadImage(base+({281:284,282:281,328:330,329:327})[f]+".jpg");ctx.globalAlpha=.28;ctx.drawImage(alt,0,0);ctx.globalAlpha=1}
 let blur=win(274,281,281,289)+win(322,329,329,338)
 if(blur>.01){
  ctx.save()
  for(let j=0;j<11;j++){
   let d=blur*(j-5)*.022
   ctx.globalAlpha=.15*blur;ctx.drawImage(img,-540*d,-338*d,1080*(1+d),675*(1+d))
  }
  ctx.restore()
 }
 const {color,points}=meta(f)
 let alpha=1-t(23,32)+win(86,96,147,156)+win(212,224,238,245)+t(353,366)
 const h=hud[color+(f<80||f>330?'R':f<125?'S':'F')]
 if(alpha>0){
  ctx.save()
  ctx.globalAlpha=alpha
  let sc=f>80&&f<250?.76:1; ctx.drawImage(h,0,0,1080,78,0,0,1080,78);ctx.drawImage(h,0,78,1080,120,78*(1-sc),78,1080*sc,120*sc);ctx.drawImage(h,0,568,1080,107,0,568+10*(1-alpha),1080,107)
  ctx.restore()
 }
 let m=1-t(22,27)+win(128,136,146,152)+win(216,226,237,241)+t(375,391)
 if(m>0){
  ctx.save();ctx.globalAlpha=m
  for(let key of ['wheel','front','door',f<60||f>300?'wing':'hood']){
   let [x,y]=pin(f,key)
   let sel=key==='wheel'&&f>16&&f<26||key==='door'&&f>231&&f<242||key==='hood'&&f>=142&&f<151
   ctx.shadowColor='#0005';ctx.shadowBlur=6
   circle(x,y,17,'#fffa');ctx.shadowBlur=0;circle(x,y,13,sel?'#df0022':'#fff')
   text('+',x,y+1,20,sel?'#fff':'#121217','normal')
  }
  ctx.restore()
 }
 row(f,['Refit wheel',f<49?'Split tire':'Fit tire','Brakes'],win(30,39,77,83))
 row(f,['Close hood','Inspect cooling'],win(152,159,172,178))
 row(f,['Close door','Lower glass','Cockpit'],win(242,251,266,271))
 row(f,['Passenger seat','Steer','Rev'],win(284,289,296,300))
 data.push(cursor(f))
 fs.writeFileSync(folder+f+'.rgba',cv.data())
 if(f%50===0)console.log(f)
}
fs.writeFileSync('control.txt',data.map(a=>a.join(' ')).join('\n'))
