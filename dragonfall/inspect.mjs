import { chromium } from "playwright";
const [pick = 0, width = 1200, height = 780] = process.argv
  .slice(2)
  .map(Number);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width, height } });
  p.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log(m.text().slice(0, 400));
  });
  p.on("pageerror", console.error);
  await p.route("**/src/engine.js*", async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /renderer\.render\(scene,\s*camera\)/,
      `
     window.checkPose=(a,pose,pos)=>{
       const time = a==="blink" ? 3.75 : .41;
       d.animate(time,0,a==="fire"?1:0,a==="flight",.09,1.8,1,0,true);
       d.fx(time,a==="fire"?1:0,false)
       if(a!=='custom'){
         macro=a==='eye'||a==='blink';detail=a==='head'||a==='fire';const [target,loc]=homePose()
         controls.target.copy(target);camera.position.copy(loc)
       }else{controls.target.set(...pose);camera.position.set(...pos)}
       controls.update()
       renderer.render(scene,camera)
       return renderer.info.render
     }
     window.checkPose("body");return`,
    );
    await route.fulfill({ response, body });
  });
  await p.goto("http://localhost:5174/");
  await p.locator(".portrait").nth(pick).click();
  await p.locator("[data-go=viewer]").first().click();
  await p.waitForFunction(() => window.checkPose);
  for (const [name, ...params] of [
    ["head"],
    ["body"],
    ["eye"],
    ["fire"],
    ["flight"],
    ["blink"],
    ["custom", [0.46, 1.53, -4.12], [1.6, 1.72, -4.69]],
    ["custom", [2, 0.4, -1.9], [6, 4.9, -9]],
    ["custom", [0, -0.38, 0.5], [8, 0.19, 2.8]],
  ].slice(0, Number(process.env.COUNT || 5))) {
    console.log(
      await p.evaluate((args) => window.checkPose(...args), [name, ...params]),
    );
    await p.screenshot({
      path: "/tmp/detail" + pick + name + (params[1]?.[0] || "") + ".jpg",
      quality: 96,
      timeout: 50000,
    });
  }
} finally {
  await browser.close();
}
