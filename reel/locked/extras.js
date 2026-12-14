import {buildEngine} from '../../src/engine'
import * as T from 'three'
import {studio} from '../../src/studio'
import {car} from '../../src/car'
const width=+new URLSearchParams(location.search).get('width')||1080
const full=Math.round(width/1.6),height=full
const scene=new T.Scene(),camera=new T.PerspectiveCamera(22,width/height,.009,100)
const renderer=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true,antialias:true})
renderer.setSize(width,height)
renderer.toneMapping=T.NeutralToneMapping
const light=studio(renderer,scene)
light(true)
scene.environmentIntensity=.55
const rim=new T.DirectionalLight(0xbddaff,2.25)
rim.position.set(4,2,1)
scene.add(rim)
const model=await car(scene),{parts,meshes,materials}=model
parts.fansRear.visible=false
materials[28].envMapIntensity=1.6
const edge=new T.DirectionalLight(0xd8e5ff,.58);edge.position.set(-5,1,4);scene.add(edge)
const canvas=document.createElement('canvas')
canvas.width=width;canvas.height=full
document.body.append(canvas)
const ctx=canvas.getContext('2d')
function background(f){
 const top=ctx.createLinearGradient(0,-width*.5764,0,width*1.2014)
 for(const [p,c] of [[0,'#06070a'],[.23,'#0d0e12'],[.43,'#191c21'],[.5,'#202329'],[.59,'#14161a'],[.79,'#090a0e'],[1,'#050608']])top.addColorStop(p,c)
 ctx.fillStyle=top;ctx.fillRect(0,0,width,full)
 ctx.save()
 ctx.translate(width*.5,full*.534)
 ctx.scale(1,.58)
 const spot=ctx.createRadialGradient(0,0,0,0,0,width*.95)
 for(const [p,c] of [[0,'#909aa9'],[.28,'#7d86919e'],[.62,'#6270804c'],[1,'#45495700']])spot.addColorStop(p,c)
 ctx.fillStyle=spot;ctx.fillRect(-width,-width,2*width,2*width)
 ctx.restore()
}
const curve=(x)=>x*x*(3-2*x)
const mix=(a,b,k)=>a+(b-a)*k
const clamp=x=>Math.max(0,Math.min(1,x))
function ease(f,a,b){return curve(clamp((f-a)/(b-a)))}
const studioCam=[-2.51,.391,7.59,.135,.65,-.012,22]
const cameras=[
 [0,studioCam],
 [18,[-2.24,.299,8.25,.085,.674,-.056,22]],
 [46,[-2.19,.391,3.25,-1.23,.395,-1.18,22]],
 [68,[-2.50,.485,3.58,-1.645,.406,-1.17,22]],
 [78,[-2.61,.522,3.68,-1.645,.382,-1.17,22]],
 [100,[-1.81,.244,8.94,.062,.676,.001,22]],
 [146,[-.704,.496,7.98,.084,.676,.092,22]],
 [172,[-.35,.719,4.91,0,.891,1.34,22]],
 [192,[-.22,1.21,2.9,0,.68,1.42,22]],
 [203,[-.105,1.28,2.79,0,.68,1.42,22]],
 [227,[-.82,.349,9.23,.074,.68,.13,22]],
 [259,[-1.982,.264,4.72,-.83,.681,.015,22]],
 [268,[-2.08,.28,3.88,-.82,.665,.014,22]],
 [285,[-2.61,.31,.615,.031,.76,.33,58]],
 [302,[-Math.PI,.355,.56,.34,.766,.35,49]],
 [323,[-Math.PI,.35,.515,.34,.772,.35,47]],
 [344,[-2.335,.35,5.71,-.68,.644,-.05,22]],
 [366,[-2.855,.328,6.88,.062,.65,.008,22]],
 [400,studioCam]
]
function pose(f){
 const i=Math.max(1,cameras.findIndex(([t])=>t>=f))
 const [t1,p1]=cameras[i-1],[t2,p2]=cameras[i]
 let v=(f-t1)/(t2-t1)
 v=mix(v,curve(v),[18,68,78,146,203,268,302,323,366,400].includes(t2)?.5:.84)
 return p1.map((x,i)=>mix(x,p2[i],v))
}
const paints=[0xa6a6a8,0xf7f7f4,0x19191b,0xe20416,0xffba00,0x1263c8]
let prevLight=false

const engine=buildEngine(scene)
let phase=0
function render(j){
 const isMotor=j>=209&&j<280,brake=j<75,loom=j>=75&&j<125
 const anchor=brake?76:loom?201:365
 const t=(a,b)=>ease(j,a,b)
 const k=brake?t(1,26)-t(51,74):loom?t(75,93)-t(108,124):t(126,150)-t(280,299)
 const tilt=t(133,148)-t(158,171)
 const deck=t(161,182)-t(280,298)
 const p=pose(anchor)
 const q=brake?[-1.84+.41*t(17,55),.136,2.27,-.841,.38,-1.211,22]:
     loom?[-.49+.29*t(85,112),1.21,1.51,-.218,.715,1.407,22]:
     [-2.43-.58*t(152,188),.31+.29*t(152,188),4.37+.33*t(152,188),0,1.04,-1.86,22]
 const cut=t(232,245)-t(269,279)
 const mot=[-2.85+1.04*t(209,278),.357+.54*cut,3.12-.40*cut,0,.466,0,22]
 const [a,b,d,x,y,z,fov]=isMotor?mot:p.map((s,i)=>mix(s,q[i],k))
 const scale=anchor===365?.88+.12*k:1
 camera.fov=2*Math.atan(Math.tan(T.MathUtils.degToRad(fov/2))/scale)*180/Math.PI
 camera.position.setFromSphericalCoords(d,Math.PI/2-b,a).add(new T.Vector3(x,y,z))
 camera.lookAt(x,y,z)
 const dx=anchor===365?.102*scale*(1-k):0
 const dy=(brake?-9:loom?73:120)*(1-k)*scale/1080
 camera.setViewOffset(width,height,-dx*width,dy*width,width,height)
 parts.rearR.position.x=brake?-1.56-.05*k:-.77
 parts.rearR.position.z=brake?-1.211+1.40*k:-1.211
 parts.rimrearR.position.x=brake?-.68*(1-k):0
 parts.rimrearR.rotation.x=brake?-.93*(1-k):0
 parts.hood.rotation.x=loom?-1.18:0
 parts.fuse.rotation.x=loom?-1.26:0
 parts.wing.rotation.x=.237*tilt
 parts.deck.rotation.x=1.22*deck
 parts.deck.position.y=.92+.19*deck
 parts.updateBays()
 model.fans.forEach(o=>o.rotation.y=loom?201*.145+(j-75)*.178:j*.172)
 model.root.visible=!isMotor
 scene.children.filter(o=>o.isMesh).forEach(o=>o.visible=!isMotor)
 engine.display(isMotor,parts.fansRear.visible)
 engine.cover.visible=j<235||j>=272
 if(isMotor){
  let sec=Math.max(0,j-213)/30*1.43
  engine.animate(sec-phase);phase=sec
 }
 const color=loom?5:0
 materials[1].color.set(paints[color]);materials[1].metalness=loom?.54:.81
 if(!prevLight){model.lights(true);prevLight=true}
 model.root.children.filter(o=>o.isSprite).forEach(o=>o.visible=loom)
 renderer.render(scene,camera)
 background()
 ctx.drawImage(renderer.domElement,0,0)
 return {data:canvas.toDataURL('image/jpeg',.977).split(',')[1],points:{},color}
}
window.render=render
