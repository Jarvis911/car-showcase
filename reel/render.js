import * as T from 'three'
import {studio} from '../src/studio'
import {car} from '../src/car'
const width=+new URLSearchParams(location.search).get('width')||1080
const height=Math.round(width*.625)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(22,1.6,.009,100)
const renderer=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true,antialias:true})
renderer.setSize(width,height)
renderer.toneMapping=T.NeutralToneMapping
const light=studio(renderer,scene)
const model=await car(scene),{parts,meshes,materials}=model
parts.fansRear.visible=false
const canvas=document.createElement('canvas')
canvas.width=width;canvas.height=height
document.body.append(canvas)
const ctx=canvas.getContext('2d')
const grad=ctx.createLinearGradient(0,0,0,height)
for(const [stop,color] of [[0,'#e7e8eb'],[.41,'#fafafc'],[.68,'#d9dade'],[1,'#f6f6f7']])grad.addColorStop(stop,color)
const curve=(x)=>x*x*(3-2*x)
const mix=(a,b,k)=>a+(b-a)*k
const clamp=x=>Math.max(0,Math.min(1,x))
function ease(f,a,b){return curve(clamp((f-a)/(b-a)))}
const studioCam=[-2.32,.218,9.16,.1,.705,-.148,22]
const cameras=[
 [0,studioCam],
 [18,[-2.10,.198,8.74,.1,.71,-.12,22]],
 [46,[-2.19,.304,4.66,-1.2,.42,-1.208,22]],
 [68,[-2.46,.364,4.06,-1.51,.415,-1.208,22]],
 [78,[-2.55,.37,4.22,-1.52,.415,-1.208,22]],
 [100,[-1.81,.188,9.15,.06,.686,-.06,22]],
 [146,[-.805,.283,9.18,.078,.696,.132,22]],
 [172,[-.41,.636,6.12,0,.898,1.36,22]],
 [192,[-.2,1.04,3.68,0,.68,1.52,22]],
 [203,[-.115,1.1,3.62,0,.68,1.52,22]],
 [227,[-.89,.277,9.6,.05,.704,.11,22]],
 [259,[-1.982,.24,5.97,-.83,.63,.015,22]],
 [268,[-2.08,.28,4.9,-.82,.665,.014,22]],
 [285,[-2.61,.31,.615,.031,.76,.33,75]],
 [302,[-Math.PI,.355,.56,.34,.766,.35,75]],
 [323,[-Math.PI,.35,.515,.34,.772,.35,72]],
 [344,[-2.335,.28,6.7,-.68,.644,-.05,22]],
 [366,[-2.71,.22,9,.14,.716,-.089,22]],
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
const hideOutside=[...Array.from({length:40},(_,i)=>i+83),...Array.from({length:17},(_,i)=>i+274).filter(i=>![277,278,279,284,285,286].includes(i))]
function render(f){
  const [a,b,d,x,y,z,fov]=pose(f),target=new T.Vector3(x,y,z)
  camera.fov=fov;camera.updateProjectionMatrix()
  camera.position.setFromSphericalCoords(d,Math.PI/2-b,a).add(target)
  camera.lookAt(target)
  const t=(a,b)=>ease(f,a,b)
  const w=t(23,46)-t(81,96),r=t(49,65)-t(77,87)
  parts.rearR.position.x=-.77-.79*w
  parts.rimrearR.position.x=-.68*r
  parts.rimrearR.rotation.x=-.93*r
  parts.hood.rotation.x=-1.18*(t(147,170)-t(205,222))
  parts.cooling.visible=parts.hood.rotation.x<-.06
  model.fans.forEach(o=>o.rotation.y=f*.145)
  parts.passenger.rotation.y=1.07*(t(237,258)-t(339,359))
  const rev=Math.sin(Math.PI*(t(293,310)-t(310,331))*.5)
  parts.tach.quaternion.setFromEuler(new T.Euler(.16,0,-2.17+4.28*rev))
  parts.steering.rotation.z=.73*(t(278,293)-t(294,310))
  if(f>273&&f<341)model.dashboard(900+Math.round(rev*810)*10)
  meshes[262].material.opacity=f>277&&f<337?.16:.88
  const color=f<99?0:f<112?3:f<125?4:f<217?5:f<336?3:0
  materials[1].color.set(paints[color])
  materials[1].metalness=[.81,.48,.59,.47,.4,.54][color]
  const lit=(f>=137&&f<222)||(f>=338&&f<388)
  if(prevLight!==lit){model.lights(lit);prevLight=lit}
  renderer.render(scene,camera)
  ctx.fillStyle=grad;ctx.fillRect(0,0,width,height)
  ctx.drawImage(renderer.domElement,0,0)
  const points={}
  for(const [key,v] of Object.entries({wheel:[parts.rearR.position.x-.17-.68*r,.351,-1.21],front:[-.94,.351,1.24],door:[-.884,.641,-.16],wing:[0,1.235,-2],hood:[0,.779,1.55]})){
    const p=new T.Vector3(...v).project(camera)
    points[key]=[.5+.5*p.x,.5-.5*p.y]
  }
  return {data:canvas.toDataURL('image/jpeg',.973).split(',')[1],points,color}
}
window.render=render
