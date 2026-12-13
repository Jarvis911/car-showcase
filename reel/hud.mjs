import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:1080,height:675}})
await page.goto('http://localhost:5173/')
await page.waitForSelector('#colors button')
await page.addStyleTag({content:`html,body,main{background:transparent!important} *{transition:none!important} #viewport,#loading,#markers,#poster,#message{display:none!important} :root{--pad:78px;--button:40px} .title{top:13%} footer{bottom:28px} .brand{width:171px} #colors{gap:13px}`})
await page.evaluate(()=>document.fonts.ready)
for(let [c,v] of [[0,'Rear ¾'],[0,'Side'],[3,'Side'],[4,'Side'],[5,'Front ¾'],[3,'Front ¾']]){
 await page.evaluate(([i,v])=>{document.querySelector('#colors').children[i].click();document.querySelector('#view span').innerText=v},[c,v])
 await page.screenshot({omitBackground:true,path:'hud'+c+v[0]+'.png'})
}
console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('#colors button'),el=>{let b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})))
await browser.close()
