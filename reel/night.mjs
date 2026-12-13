import {chromium} from 'playwright'
import fs from 'node:fs'
const args=process.argv.slice(2).map(Number)
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage()
page.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,300))})
page.on('pageerror',e=>console.error(e))
await page.goto('http://localhost:5173/reel/night.html?width='+(process.env.W||1080))
await page.waitForFunction(()=>!!window.render)
let time=Date.now(),n=0
const dest=process.env.OUT||'/tmp/portrait/'
fs.mkdirSync(dest,{recursive:true})
for(let f of args.length?args:Array.from({length:400},(_,i)=>i)){
 if(fs.existsSync(dest+f+'.json')&&!process.env.FORCE)continue
 const {data,points,color}=await page.evaluate(f=>window.render(f),f)
 fs.writeFileSync(dest+f+'.jpg',Buffer.from(data,'base64'))
 fs.writeFileSync(dest+f+'.json',JSON.stringify({points,color}))
 n++
 if(n%10===0||args.length)console.log(f,((Date.now()-time)/n).toFixed(0),'ms/frame')
}
await browser.close()
