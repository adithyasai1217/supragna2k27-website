import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const source='public/models/red-chinese-dragon.glb';
export function decodeGlb(bytes) { const size=bytes.readUInt32LE(12);return {json:JSON.parse(bytes.subarray(20,20+size)),bin:bytes.subarray(28+size)}; }
export function encodeGlb(json,bin) {const raw=Buffer.from(JSON.stringify(json)),text=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(text);const data=Buffer.alloc(Math.ceil(bin.length/4)*4);bin.copy(data);const header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+text.length+data.length,8);header.writeUInt32LE(text.length,12);header.writeUInt32LE(0x4e4f534a,16);const chunk=Buffer.alloc(8);chunk.writeUInt32LE(data.length);chunk.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,text,chunk,data]);}
export function repack(json,bin,replacements) {
 const result=structuredClone(json),chunks=[],cache=new Map();let offset=0;
 const append=(key,data)=>{if(cache.has(key))return cache.get(key);const value=offset;chunks.push(data);offset+=data.length;const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}cache.set(key,value);return value};
 result.bufferViews.forEach((view,i)=>{const old=json.bufferViews[i];if(old.buffer===0){const data=replacements.get(i)??bin.subarray(old.byteOffset??0,(old.byteOffset??0)+old.byteLength);view.byteOffset=append('view:'+i,data);view.byteLength=data.length}const compressed=view.extensions?.EXT_meshopt_compression;if(compressed?.buffer===0){const start=compressed.byteOffset??0;compressed.byteOffset=append(`${start}:${compressed.byteLength}`,bin.subarray(start,start+compressed.byteLength))}});
 result.buffers[0].byteLength=offset;return encodeGlb(result,Buffer.concat(chunks));
}
export async function generateDerivatives() {
 const original=await readFile(source),{json,bin}=decodeGlb(original);const manifest={source,sourceSha256:createHash('sha256').update(original).digest('hex'),originalBytes:original.length,tiers:{}};
 await mkdir('public/models/adaptive',{recursive:true});
 for(const[tier,size]of[['balanced',2048],['low',1024]]){
  const replacements=new Map(),images=[];
  for(let i=0;i<json.images.length;i++){
   const image=json.images[i],v=json.bufferViews[image.bufferView],raw=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),target=i===2?1024:size;
   const {data,info}=await sharp(raw).resize(target,target).removeAlpha().raw().toBuffer({resolveWithObject:true});
   if(i===0)for(let p=0;p<data.length;p+=3){const x=data[p]/127.5-1,y=data[p+1]/127.5-1,z=data[p+2]/127.5-1,n=Math.hypot(x,y,z)||1;data[p]=Math.round((x/n+1)*127.5);data[p+1]=Math.round((y/n+1)*127.5);data[p+2]=Math.round((z/n+1)*127.5)}
   const encoded=await sharp(data,{raw:info}).webp({quality:tier==='balanced'?97:95,effort:6,smartSubsample:true}).toBuffer();
   replacements.set(image.bufferView,encoded);images.push({width:target,height:target,bytes:encoded.length,rgbaBytes:target*target*4});

  }
  const output=repack(json,bin,replacements),filename=`red-dragon-${tier}.glb`;await writeFile('public/models/adaptive/'+filename,output);manifest.tiers[tier]={filename,bytes:output.length,images,decodedTextureBytes:images.reduce((s,i)=>s+i.rgbaBytes,0),sha256:createHash('sha256').update(output).digest('hex')};
 }
 await writeFile('public/models/adaptive/manifest.json',JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify(manifest,null,2));
}
if(process.argv[1]?.endsWith('generate-dragon-tiers.mjs'))await generateDerivatives();
