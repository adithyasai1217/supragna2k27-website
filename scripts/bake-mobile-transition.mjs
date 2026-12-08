import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {chromium} = await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE || 'tmp/qa-tools/node_modules/playwright/index.mjs')).href);
import sharp from 'sharp';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sourceSha256 = createHash('sha256').update(await readFile('public/models/red-chinese-dragon.glb')).digest('hex');
const browser=await chromium.launch();
try {
 const p=await browser.newPage();await p.goto((process.env.BAKE_BASE_URL || 'http://127.0.0.1:5183') + '/contact');
 await p.evaluate(async()=>{
  const {Dragon3D}=await import('/src/dragon/dragon3d.ts');const {transitionFlight}=await import('/src/transition/flight.ts');const {mobileTransitionWidth}=await import('/src/dragon/mobileFlight.ts');
  window.bake={Dragon3D,transitionFlight,mobileTransitionWidth};
 });
 await mkdir('public/images/transition',{recursive:true});
 for(const [name,width,height] of [['portrait',412,838],['landscape',740,412]]) {
  await p.evaluate(async({width,height})=>{const b=window.bake;const c=document.createElement('canvas');document.body.append(c);b.d=b.Dragon3D.for(c);b.c=c;b.width=width;b.height=height;b.d.resize(width,height,.75);while(!b.d.ready)await new Promise(r=>setTimeout(r,20));b.W=b.mobileTransitionWidth(width);b.body=b.d.lengthFor(b.W);b.flight=b.transitionFlight(width,height,b.body,b.W*3);},{width,height});
  const frames=[],mouths=[];
  for(let i=0;i<91;i++) {
   const data=await p.evaluate(i=>{const b=window.bake,x=i/90,progress=x+.28*x*(1-x)*(2*x-1),f=b.flight,head=f.start+progress*(f.end-f.start),spine=f.path.spine(head-b.body,head,b.W*.22).map(p=>({...p,z:0}));b.d.setSpine(spine);b.d.pose.update(spine,b.d.width,1/60,false,true);b.d.renderer.render(b.d.scene,b.d.camera);return {png:b.c.toDataURL('image/png').split(',')[1],mouth:b.d.mouth(b.W),wipe:spine.at(-1).x/b.width-.04};},i);
   frames.push(Buffer.from(data.png,'base64'));mouths.push({mouth:data.mouth,wipe:data.wipe});
  }
  let top=Infinity,bottom=0;const fw=Math.round(width*.75),fh=Math.round(height*.75);
  for(const frame of frames){const {data,info}=await sharp(frame).raw().toBuffer({resolveWithObject:true});for(let y=0;y<info.height;y++){let found=false;for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>3){found=true;break;}if(found){top=Math.min(top,y);bottom=Math.max(bottom,y+1)}}}
  top=Math.max(0,top-2);bottom=Math.min(fh,bottom+2);const ch=bottom-top,cols=10,rows=10;
  const tiles=await Promise.all(frames.map(async(input,i)=>({input:await sharp(input).extract({left:0,top,width:fw,height:ch}).png().toBuffer(),left:i%cols*fw,top:Math.floor(i/cols)*ch})));
  await sharp({create:{width:fw*cols,height:ch*rows,channels:4,background:'#00000000'}}).composite(tiles).webp({quality:85,alphaQuality:100}).toFile(`public/images/transition/${name}.webp`);
  await writeFile(`public/images/transition/${name}.json`,JSON.stringify({sourceSha256,width,height,ratio:.75,frameWidth:fw,frameHeight:ch,top,columns:cols,frames:mouths}));console.log({name,fw,ch,top});
  await p.evaluate(()=>{window.bake.c.remove();window.bake.d.release()});
 }
}finally{await browser.close()}
