import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const {chromium,firefox,webkit,devices} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=(process.env.RUNTIME_BASE_URL || 'http://127.0.0.1:5184').replace(/\/$/, ''), results=[];
const routes=['','events','schools','aboutus','contact','sponsors','mediaPartners','brochure','register','school-of-engineering','school-of-science','school-of-management','school-of-arts-and-commerce','school-of-law'];
for (const [name,engine] of Object.entries(process.env.RUNTIME_FAILURES_ONLY ? {} : {chromium,firefox,webkit}).filter(([name])=>!process.env.RUNTIME_ENGINES || process.env.RUNTIME_ENGINES.split(',').includes(name))) {
 const browser=await engine.launch();
 try {
  for(const width of [320,375,390,430,768,1024,1440,1920]) {
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});page.setDefaultTimeout(6000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*.glb*',r=>r.fulfill({status:503,body:'Injected model outage'}));
   await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args)}});
   for(const route of routes) {
    const response=await page.goto(`${base}/${route}${route ? '/' : ''}`);assert.equal(response.status(),200);
    await page.waitForFunction(()=>!document.querySelector('.page-loading'));
    if (!route) { await page.getByRole('button',{name:'Enter',exact:true}).click(); await page.locator('.in').waitFor({state:'detached'}); }
    await page.locator('main').waitFor({state:'visible'});
    if (['','events','schools','aboutus'].includes(route)) await page.waitForFunction(()=>{const canvas=document.querySelector('canvas[data-dragon-state]');return canvas && ['failed','unavailable','ready'].includes(canvas.dataset.dragonState)});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`${name} ${width} ${route} overflow`);
    if(route==='register')assert.match(await page.locator('main').innerText(),/coming soon/i);
   }
   assert.deepEqual(errors,[],`${name} ${width} page errors`);results.push({engine:name,width,routes:routes.length,status:'pass'});await writeFile('tmp/runtime-browser.json',JSON.stringify(results,null,2));await page.close();
  }
 } finally {await browser.close()}
 console.log(name,'layout passed');
}
const browser=await chromium.launch();
async function scenario(name,run,device=devices['Pixel 7']) {
 const page=await browser.newPage(device);page.setDefaultTimeout(6000);
 try {await run(page);results.push({case:name,status:'pass'});console.log(name,'passed')}
 catch(error){results.push({case:name,status:'fail',error:error.message});console.log(name,error.message)}finally{await page.close()}
}
const contact=async page=>{await page.goto(base+'/contact/');await page.getByRole('link',{name:'Sponsors',exact:true}).waitFor()};
const sponsor=page=>page.getByRole('link',{name:'Sponsors',exact:true}).click();
const arrived=async(page,path='sponsors')=>{await page.waitForURL(new RegExp('/'+path+'/?$'),{timeout:10000});await page.waitForFunction(()=>!document.querySelector('.tx,.transition-fallback'));};
try {
 await scenario('trailing-slash-active-navigation',async p=>{await contact(p);assert.equal(await p.getByRole('link',{name:'Contact',exact:true}).getAttribute('aria-current'),'page')});
 await scenario('query-add-change-remove-hash-history',async p=>{await p.goto(base+'/register/?school=engineering#form');await p.getByRole('link',{name:'Register',exact:true}).first().click();assert.equal(new URL(p.url()).search,'');assert.equal(new URL(p.url()).hash,'');await p.goBack();assert.equal(new URL(p.url()).search,'?school=engineering');await p.goForward();assert.equal(new URL(p.url()).search,'')});
 await scenario('Canvas2D-null',async p=>{const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='2d'?null:get.call(this,t,...a)}});await contact(p);await sponsor(p);await arrived(p);assert.deepEqual(errors,[])});
 await scenario('WebGL-unavailable',async p=>{await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.includes('webgl')?null:get.call(this,t,...a)}});await contact(p);await sponsor(p);await arrived(p)}, {viewport:{width:1440,height:900}});
 for(const failure of ['failed','stalled']) await scenario(failure+'-GLB',async p=>{await p.route('**/*.glb*',r=>failure==='failed'?r.abort():new Promise(()=>{}));await contact(p);await sponsor(p);await arrived(p)}, {viewport:{width:1440,height:900}});
 await scenario('stalled-transition-chunk',async p=>{await p.route('**/MobileTransition-*.js',()=>new Promise(()=>{}));await contact(p);await sponsor(p);await arrived(p)});
 await scenario('intro-drawing-exception',async p=>{const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{const clear=CanvasRenderingContext2D.prototype.clearRect;CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.closest('.in'))throw Error('injected intro drawing failure');return clear.apply(this,args)}});await p.route('**/*.glb*',r=>r.abort());await p.goto(base+'/');await p.getByRole('button',{name:'Enter',exact:true}).click();await p.locator('.in').waitFor({state:'detached'});await p.locator('main').waitFor({state:'visible'});assert.deepEqual(errors,[])});
 await scenario('transition-drawing-exception',async p=>{const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{const clear=CanvasRenderingContext2D.prototype.clearRect;CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.closest('.tx'))throw Error('injected transition drawing failure');return clear.apply(this,args)}});await contact(p);await sponsor(p);await arrived(p);assert.deepEqual(errors,[])});
 await scenario('sprite-decode-failure',async p=>{await p.addInitScript(()=>HTMLImageElement.prototype.decode=function(){return Promise.reject(new Error('injected decode failure'))});await contact(p);await sponsor(p);await arrived(p)});
 await scenario('sprite-decode-stall',async p=>{await p.addInitScript(()=>HTMLImageElement.prototype.decode=function(){return new Promise(()=>{})});await contact(p);await sponsor(p);await arrived(p)});
 await scenario('rotation-both-directions-without-restart',async p=>{await contact(p);await sponsor(p);await p.locator('.tx-mobile').waitFor();await p.setViewportSize({width:844,height:390});await p.waitForTimeout(400);assert.equal(await p.locator('.tx:not(.tx-mobile)').count(),0);await p.setViewportSize({width:390,height:844});await arrived(p)});
 await scenario('rapid-clicks-and-back-mid-transition',async p=>{await contact(p);await p.evaluate(()=>{for(const name of ['Sponsors','About','Events'])Array.from(document.querySelectorAll('a')).find(a=>a.textContent.trim().endsWith(name))?.click()});await arrived(p,'events');await p.goBack();await p.waitForTimeout(2500);assert.equal(await p.locator('.tx').count(),0)});
 await scenario('failed-route-chunk-and-Retry-recovery',async p=>{await p.route('**/Sponers-*.js',r=>r.abort());await contact(p);await sponsor(p);await p.getByRole('button',{name:'Retry',exact:true}).waitFor();assert.equal(await p.locator('.tx').count(),0);await p.unroute('**/Sponers-*.js');await p.getByRole('button',{name:'Retry',exact:true}).click();await p.waitForFunction(()=>!document.querySelector('.page-loading'));assert.equal(await p.locator('.route-recovery').count(),0)});
 await scenario('stalled-route-chunk-deadline',async p=>{await p.route('**/Sponers-*.js',()=>new Promise(()=>{}));await contact(p);await sponsor(p);await p.getByRole('button',{name:'Retry',exact:true}).waitFor({timeout:25000});assert.equal(await p.locator('.tx').count(),0)});
 await scenario('reduced-motion-no-transition',async p=>{await contact(p);await sponsor(p);await arrived(p);assert.equal(await p.locator('.tx').count(),0)}, {...devices['iPhone 13'],reducedMotion:'reduce'});
 await scenario('render-exception-recovery',async p=>{await p.route('**/ContactPage-*.js',r=>r.fulfill({contentType:'text/javascript',body: 'export default function BrokenPage(){throw new Error("injected render failure")}' }));await p.goto(base+'/contact/');await p.getByRole('button',{name:'Retry',exact:true}).waitFor();await p.getByRole('link',{name:'Return Home',exact:true}).waitFor()});
 await scenario('WebGL-context-loss-restoration',async p=>{await p.goto(base+'/events/');await p.locator('canvas[data-dragon-state=ready]').waitFor({timeout:90000});await p.evaluate(()=>{const canvas=document.querySelector('canvas[data-dragon-state]');window.contextTest=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');if(!window.contextTest)throw Error('Context loss extension unavailable');window.contextTest.loseContext()});await p.locator('canvas[data-dragon-state=lost]').waitFor({state:'attached'});await p.waitForTimeout(300);await p.evaluate(()=>window.contextTest.restoreContext());await p.locator('canvas[data-dragon-state=ready]').waitFor();await p.getByRole('link',{name:'Contact',exact:true}).click();await arrived(p,'contact')},{viewport:{width:1440,height:900}});
 await scenario('invalid-route-noindex',async p=>{await p.route('**/not-a-real-page',async r=>r.fulfill({status:404,contentType:'text/html',body:await(await p.request.get(base+'/404.html')).text()}));await p.goto(base+'/not-a-real-page');await p.getByText('This path').waitFor();assert.equal(await p.locator('meta[name="robots"]').getAttribute('content'),'noindex')});
 for (const [name,engine,device] of [['Android',chromium,devices['Pixel 7']],['iPhone',webkit,devices['iPhone 13']]]) {
  const mobileBrowser=await engine.launch();const page=await mobileBrowser.newPage(device);
  try {await contact(page);await sponsor(page);await arrived(page);await page.setViewportSize({width:844,height:390});await page.getByRole('link',{name:'Contact',exact:true}).click();await arrived(page,'contact');results.push({case:name+'-device-navigation',status:'pass'});}
  finally {await mobileBrowser.close()}
 }
 await writeFile('tmp/runtime-browser.json',JSON.stringify(results,null,2));assert(!results.some(r=>r.status==='fail'));
} finally {await browser.close();await writeFile('tmp/runtime-browser.json',JSON.stringify(results,null,2))}
