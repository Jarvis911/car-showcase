import * as T from 'three'
import {studio} from '../src/studio'
import {car} from '../src/car'
const width=+new URLSearchParams(location.search).get('width')||1080
const full=Math.round(width*16/9),height=full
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
 const top=ctx.createLinearGradient(0,0,0,full)
 for(const [p,c] of [[0,'#06070a'],[.23,'#0d0e12'],[.43,'#191c21'],[.5,'#202329'],[.59,'#14161a'],[.79,'#090a0e'],[1,'#050608']])top.addColorStop(p,c)
 ctx.fillStyle=top;ctx.fillRect(0,0,width,full)
 ctx.save()
 ctx.translate(width*.5,full*.512)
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

function render(f){
  const [a,b,d,x,y,z,fov]=pose(f),target=new T.Vector3(x,y,z)
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(fov/2))*1.6*height/width));camera.updateProjectionMatrix()
  camera.position.setFromSphericalCoords(d,Math.PI/2-b,a).add(target)
  camera.lookAt(target)
  const t=(a,b)=>ease(f,a,b)
  let shift=.066*(1-t(0,18))+.035*(1-t(19,29))*t(0,18)+.027*(t(108,119)-t(120,138))+.018*(t(99,106)-t(107,116))+.103*t(342,362)-.037*t(366,400)
  const band=(f<28||f>87&&f<149||f>220&&f<244||f>=360)?.56:((f<160||f>240&&f<270)?.74:1)
  const offset=Math.round((1-band)*height/4)*2,actual=height-2*offset
  if(renderer.domElement.height!==actual)renderer.setSize(width,actual)
  camera.setViewOffset(width,height,-shift*width,offset,width,actual)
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
  const lit=f<90||(f>=137&&f<222)||f>=338
  if(prevLight!==lit){model.lights(lit);prevLight=lit}
  model.root.children.filter(o=>o.isSprite).forEach(o=>o.visible=lit&&f>130&&f<225)
  renderer.render(scene,camera)
  background(f)
  ctx.drawImage(renderer.domElement,0,offset)
  const points={}
  for(const [key,v] of Object.entries({wheel:[parts.rearR.position.x-.17-.68*r,.351,-1.21],front:[-.94,.351,1.24],door:[-.884,.641,-.16],wing:[0,1.235,-2],hood:[0,.779,1.55]})){
    const p=new T.Vector3(...v).project(camera)
    points[key]=[.5+.5*p.x,.5-.5*p.y*actual/full]
  }
  return {data:canvas.toDataURL('image/jpeg',.973).split(',')[1],points,color}
}
window.render=render
