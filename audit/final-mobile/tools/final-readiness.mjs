import {chromium,devices} from '../../../tmp/qa-tools/node_modules/playwright/index.mjs';import{writeFile,readFile}from'node:fs/promises';
const results=process.env.RUNTIME_AFTER_ONLY ? JSON.parse(await readFile('tmp/final-model-readiness.json','utf8')).filter(r=>r.version==='before') : [];
for(const [version,port]of(process.env.RUNTIME_AFTER_ONLY?[['after',5190]]:[['before',5191],['after',5190]])){
 const browser=await chromium.launch();const p=await browser.newPage({...devices['Pixel 7'],viewport:{width:390,height:844}});p.setDefaultTimeout(150000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  const cdp=await p.context().newCDPSession(p);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.goto(`http://127.0.0.1:${port}/`,{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'Enter',exact:true}).waitFor();
  const initial=await p.evaluate(()=>performance.now());await p.evaluate(()=>window.entryTime=performance.now());await p.getByRole('button',{name:'Enter',exact:true}).click();
  await p.locator('canvas[data-dragon-state=ready]').waitFor();
  await p.evaluate(async()=>{const u=performance.getEntriesByType('resource').find(r=>/\/dragon3d-[\w-]+\.js/.test(r.name)).name;const m=await import(u),C=Object.values(m).find(v=>typeof v==='function'&&v.prototype?.lengthFor);window.dragon=C.for(document.querySelector('canvas[data-dragon-state]'))});
  await p.waitForFunction(()=>window.dragon.renderedVisible&&window.dragon.pose?.curve.points.length>1);
  const measured=await p.evaluate(()=>({entryToRenderedMs:performance.now()-window.entryTime,modelRequest:performance.getEntriesByType('resource').filter(r=>r.name.includes('.glb')).map(r=>({duration:r.duration,encodedBodySize:r.encodedBodySize,transferSize:r.transferSize})),dpr:devicePixelRatio,rendererRatio:window.dragon.renderer.getPixelRatio()}));
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await p.screenshot({path:`tmp/final-${version}-dragon-mobile.png`});const item={version,initialUntilEnterButtonMs:initial,...measured,errors};results.push(item);console.log(item);
 }finally{await browser.close();await writeFile('tmp/final-model-readiness.json',JSON.stringify(results,null,2))}
}
