import desktopConfig from '../../../tmp/qa-tools/node_modules/lighthouse/core/config/lr-desktop-config.js';
import lighthouse from '../../../tmp/qa-tools/node_modules/lighthouse/core/index.js';
import * as chromeLauncher from '../../../tmp/qa-tools/node_modules/chrome-launcher/dist/index.js';
import {chromium} from '../../../tmp/qa-tools/node_modules/playwright/index.mjs';
import {writeFile,readFile} from 'node:fs/promises';
const results=process.env.RUNTIME_AFTER_ONLY ? JSON.parse(await readFile('tmp/final-hardware-lighthouse-summary.json','utf8')).filter(r=>r.version==='before') : [];
for(const [version,port] of (process.env.RUNTIME_AFTER_ONLY ? [['after',5190]] : [['before',5191],['after',5190]]))for(const mobile of [true,false]){
 const chrome=await chromeLauncher.launch({chromePath:chromium.executablePath(),chromeFlags:['--headless','--no-sandbox','--disable-dev-shm-usage','--use-angle=d3d11','--use-gl=angle','--enable-gpu']});
 try{
  const result=await lighthouse(`http://127.0.0.1:${port}/`,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo'],formFactor:mobile?'mobile':'desktop',screenEmulation:{mobile,width:mobile?390:1440,height:mobile?844:900,deviceScaleFactor:mobile?2:1,disabled:false}},mobile?undefined:desktopConfig);
  const r=result.lhr;await writeFile(`tmp/final-hardware-lighthouse-${version}-${mobile?'mobile':'desktop'}.json`,JSON.stringify(r));
  const item={version,mobile,scores:Object.fromEntries(Object.entries(r.categories).map(([k,v])=>[k,v.score])),metrics:Object.fromEntries(['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index'].map(k=>[k,r.audits[k]?.numericValue]))};results.push(item);console.log(item);
 }finally{await chrome.kill()}
}
await writeFile('tmp/final-hardware-lighthouse-summary.json',JSON.stringify(results,null,2));
