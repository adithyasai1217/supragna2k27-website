import {Texture} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
// Geometry tests run without a browser image decoder. Embedded PNG integrity is
// checked separately; the browser review exercises their actual appearance.
export const loadGeometry = bytes => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 .register(()=>({name:'NodeGeometryTextures',loadTexture:()=>Promise.resolve(new Texture())}))
 .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
