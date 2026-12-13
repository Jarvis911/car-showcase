import {createCanvas,loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
const keys=[
  ['esc','☼','☀','▣','⌕','♩','☾','◂◂','▸Ⅱ','▸▸','◁','◁ )','◁ ))','◉'],
  ['~ `','! 1','@ 2','# 3','$ 4','% 5','^ 6','& 7','* 8','( 9',') 0','_ -','+ =','delete'],
  ['tab',...'QWERTYUIOP','{ [','} ]','| \\'],
  ['caps lock',...'ASDFGHJKL',': ;','" \'','return'],
  ['shift',...'ZXCVBNM','< ,','> .','? /','shift'],
  ['fn','control','option','command','','command','option','◂','▴ ▾','▸']
]
let c=createCanvas(3200,1280),g=c.getContext('2d')
g.fillStyle='black';g.fillRect(0,0,3200,1280)
const rowLen=[[1.4,...Array(12).fill(1),1.6],[...Array(13).fill(1),2],[1.5,...Array(12).fill(1),1.5],[1.8,...Array(11).fill(1),2.2],[2.3,...Array(10).fill(1),2.7],[1,1,1,1.22,5.56,1.22,1,1,1,1]]
let look=[]
for(let r=0;r<6;r++){
 let x=0
 for(let n=0;n<keys[r].length;n++){
  const width=rowLen[r][n],u=(x+width/2)*200,y=100+r*200
  const ch=keys[r][n]
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff'
  function legend(txt,px,py,size){g.font=size+'px "Liberation Sans", "DejaVu Sans"';g.fillText(txt,px,py)}
  if(ch.length===3&&ch[1]===' '&&r>0){
   legend(ch[0],u,y-35,40);legend(ch[2],u,y+37,40)
  } else if(r===0&&n>0&&n<13){
   legend(ch,u,y-16,36);legend('F'+n,u,y+48,22)
  } else if(ch.length>1){
   let off=width*100-32
   g.textAlign=n>4?'right':'left'
   legend(ch,u+(n>4?off:-off),y+39,28)
   if(r==5)legend(['◎','⌃','⌥','⌘','','⌘','⌥'][n]||'',u,y-30,35)
   if(r==3&&n==0)legend('•',u-off,y-40,35)
  } else legend(ch,u,y,r==0?42:50)
  for(let h=0;h<1500;h++)if(h>=x*100&&h<(x+width)*100)look[r*1500+h]=[x+width/2,width]
  x+=width
 }
}
fs.writeFileSync('keyboard.raw',c.data());fs.writeFileSync('keys.bin',Buffer.from(new Float32Array(look.flat()).buffer))
let poster=createCanvas(1000,1200),p=poster.getContext('2d')
const pic=await loadImage('/tmp/portrait/101.jpg')
p.fillStyle='#181414';p.fillRect(0,0,1000,1200)
p.drawImage(pic,125,637,833,777,0,0,1000,930)
p.fillStyle='#080609';p.fillRect(0,930,1000,270)
fs.writeFileSync('poster.raw',poster.data())
