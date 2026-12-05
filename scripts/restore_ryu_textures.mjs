import fs from 'node:fs';
function read(path){const bytes=fs.readFileSync(path),length=bytes.readUInt32LE(12);return {json:JSON.parse(bytes.subarray(20,20+length)),bin:bytes.subarray(28+length)}}
const source=read('public/models/ryu-original.glb'),rig=read('tmp/ryu-rigged-raw.glb');
const sm=source.json.materials[0],rm=rig.json.materials[0];
const slots=m=>[m.normalTexture,m.pbrMetallicRoughness.baseColorTexture,m.pbrMetallicRoughness.metallicRoughnessTexture];
const replacements=new Map();
slots(rm).forEach((slot,i)=>{const image=(asset,s)=>asset.json.images[asset.json.textures[s.index].extensions.EXT_texture_webp.source];const sv=source.json.bufferViews[image(source,slots(sm)[i]).bufferView];const ri=image(rig,slot);replacements.set(ri.bufferView,source.bin.subarray(sv.byteOffset,sv.byteOffset+sv.byteLength));slot.extensions=structuredClone(slots(sm)[i].extensions)});
let offset=0;const parts=[];
rig.json.bufferViews.forEach((view,i)=>{const data=replacements.get(i)??rig.bin.subarray(view.byteOffset,view.byteOffset+view.byteLength);const padding=(4-offset%4)%4;if(padding){parts.push(Buffer.alloc(padding));offset+=padding}view.byteOffset=offset;view.byteLength=data.length;parts.push(data);offset+=data.length});
rig.json.buffers[0].byteLength=offset;let json=Buffer.from(JSON.stringify(rig.json));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);let bin=Buffer.concat(parts);bin=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);const header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const bh=Buffer.alloc(8);bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);fs.writeFileSync('tmp/ryu-rigged-original-textures.glb',Buffer.concat([header,json,bh,bin]));
console.log('Restored all three original texture payloads, without re-encoding.');
