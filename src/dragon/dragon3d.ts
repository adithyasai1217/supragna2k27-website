import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Mouth } from './draw';

export type P3 = { x: number; y: number; z: number };
// Scene-space measurements of the supplied GLB. +Z runs tail to head; +Y is up.
const TAIL = -0.949386, NECK = 0.64, TRUNK_WIDTH = 0.12, SAMPLES = 192;
const instances = new WeakMap<HTMLCanvasElement, Dragon3D>();
let model: Promise<THREE.Group> | undefined;
/** Original supplied file, unchanged. Shared geometry and textures are downloaded once. */
export function loadDragon() {
  return model ??= new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/ryu-original.glb`)
    .then(gltf => { gltf.scene.updateMatrixWorld(true); return gltf.scene; })
    .catch(error => { model = undefined; throw error; });
}
export const headReach = (width: number) => width * 3;

// Bend the source triangles on the GPU, retaining their UVs/materials. Rigid
// anchors protect the skull, horns, muzzle, tail fan and claws on curved paths.
const placement = /* glsl */`
uniform sampler2D ryuCurve;
uniform mat4 ryuRestMatrix;
uniform float ryuScale;
vec3 ryuRead(float i, float row) {
  return texture2D(ryuCurve, vec2((i + 0.5) / ${SAMPLES}.0, (row + 0.5) / 3.0)).xyz;
}
void ryuPlacement(vec3 rest, out vec3 origin, out mat3 frame, out float anchor) {
  anchor = clamp(rest.z, -0.76, ${NECK});
  float leg = 1.0 - smoothstep(-0.10, -0.04, rest.y);
  float legAnchor = rest.z > 0.25 ? 0.54 : -0.015;
  anchor = mix(anchor, legAnchor, leg * step(-0.18, rest.z) * step(rest.z, 0.66));
  float u = clamp((anchor - ${TAIL}) / ${NECK - TAIL}, 0.0, 1.0) * ${SAMPLES - 1}.0;
  float i = min(floor(u), ${SAMPLES - 2}.0), f = u - i;
  origin = mix(ryuRead(i, 0.0), ryuRead(i + 1.0, 0.0), f);
  vec3 t = normalize(mix(ryuRead(i, 1.0), ryuRead(i + 1.0, 1.0), f));
  vec3 n = normalize(mix(ryuRead(i, 2.0), ryuRead(i + 1.0, 2.0), f));
  n = normalize(n - t * dot(n, t));
  frame = mat3(-normalize(cross(t, n)), n, t);
}
`;

export class Dragon3D {
  static for(canvas: HTMLCanvasElement) {
    let dragon = instances.get(canvas);
    if (!dragon) instances.set(canvas, dragon = new Dragon3D(canvas));
    return dragon;
  }
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(28, 1, 10, 20000);
  ready = false;
  visible = false;
  private group = new THREE.Group();
  private curveData = new Float32Array(SAMPLES * 3 * 4);
  private curve = new THREE.DataTexture(this.curveData, SAMPLES, 3, THREE.RGBAFormat, THREE.FloatType);
  private scale = { value: 1 };
  private vw = 1;
  private vh = 1;
  private width = 40;
  private roll = Math.PI;
  private hasSpine = false;
  private lastFrame = performance.now();
  private points: THREE.Vector3[] = [];
  private disposed = false;
  private environment: THREE.WebGLRenderTarget;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer), room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.04);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.65;
    room.dispose(); pmrem.dispose();
    this.scene.add(new THREE.HemisphereLight(0xfff5e8, 0x342428, 1.4));
    const key = new THREE.DirectionalLight(0xfff3df, 2.5);
    key.position.set(-0.5, 1, 2); this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 1);
    fill.position.set(1, -0.3, 1); this.scene.add(fill);
    this.scene.add(this.group);
    this.curve.needsUpdate = true;
    void loadDragon().then(source => {
      if (this.disposed) return;
      source.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        const materials = (Array.isArray(node.material) ? node.material : [node.material]).map(original => {
          const material = original.clone();
          material.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
            shader.uniforms.ryuCurve = { value: this.curve };
            shader.uniforms.ryuRestMatrix = { value: node.matrixWorld.clone() };
            shader.uniforms.ryuScale = this.scale;
            shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${placement}`)
              .replace('#include <beginnormal_vertex>', `
                vec3 ryuRest = (ryuRestMatrix * vec4(position, 1.0)).xyz;
                vec3 ryuOrigin; mat3 ryuFrame; float ryuAnchor;
                ryuPlacement(ryuRest, ryuOrigin, ryuFrame, ryuAnchor);
                vec3 objectNormal = ryuFrame * normalize(mat3(ryuRestMatrix) * normal);
                #ifdef USE_TANGENT
                  vec3 objectTangent = ryuFrame * normalize(mat3(ryuRestMatrix) * tangent.xyz);
                #endif
              `)
              .replace('#include <begin_vertex>', `
                vec3 transformed = ryuOrigin + ryuFrame * vec3(ryuRest.x, ryuRest.y, ryuRest.z - ryuAnchor) * ryuScale;
              `);
          };
          material.customProgramCacheKey = () => 'supplied-ryu-curve-v1';
          return material;
        });
        const mesh = new THREE.Mesh(node.geometry, Array.isArray(node.material) ? materials : materials[0]);
        mesh.frustumCulled = false;
        this.group.add(mesh);
      });
      this.ready = true;
    }).catch(error => console.error('The supplied dragon model could not load.', error));
  }

  lengthFor(width: number) { return width * (NECK - TAIL) / TRUNK_WIDTH; }
  // This file has an open mouth but no jaw rig. Retain the existing breath timer.
  jawOpen() { return undefined; }
  resize(width: number, height: number, dpr: number) {
    this.vw = width; this.vh = height;
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(width, height, false);
    const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camera.aspect = width / height;
    this.camera.position.set(width / 2, -height / 2, distance);
    this.camera.near = distance * 0.05; this.camera.far = distance * 4;
    this.camera.lookAt(width / 2, -height / 2, 0); this.camera.updateProjectionMatrix();
  }

  setSpine(points: P3[], bodyWidth?: number) {
    if (points.length < 2) { this.visible = false; return; }
    this.visible = true;
    const distances = [0];
    for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y, points[i].z - points[i - 1].z));
    const length = distances.at(-1) || 1;
    this.width = bodyWidth ?? length * TRUNK_WIDTH / (NECK - TAIL);
    this.scale.value = this.width / TRUNK_WIDTH;
    this.points.length = 0;
    let cursor = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const distance = length * i / (SAMPLES - 1);
      while (cursor < points.length - 2 && distances[cursor + 1] < distance) cursor++;
      const f = (distance - distances[cursor]) / (distances[cursor + 1] - distances[cursor] || 1);
      const a = points[cursor], b = points[cursor + 1];
      this.points.push(new THREE.Vector3(a.x + (b.x - a.x) * f, -a.y - (b.y - a.y) * f, a.z + (b.z - a.z) * f));
    }
    const now = performance.now(), dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const headDirection = this.points[SAMPLES - 1].clone().sub(this.points[SAMPLES - 12]);
    // Bank through turns rather than snapping between upright and inverted frames.
    const wantedRoll = headDirection.x < 0 ? Math.PI : 0;
    if (!this.hasSpine || window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.roll = wantedRoll;
    else this.roll += (wantedRoll - this.roll) * (1 - Math.exp(-dt * 7));
    this.hasSpine = true;
    for (let i = 0; i < SAMPLES; i++) {
      const tangent = this.points[Math.min(SAMPLES - 1, i + 2)].clone().sub(this.points[Math.max(0, i - 2)]).normalize();
      const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize().applyAxisAngle(tangent, this.roll);
      for (const [row, vector] of [this.points[i], tangent, normal].entries()) {
        const offset = (row * SAMPLES + i) * 4;
        this.curveData[offset] = vector.x; this.curveData[offset + 1] = vector.y; this.curveData[offset + 2] = vector.z;
      }
    }
    this.curve.needsUpdate = true;
  }

  mouth(width: number): Mouth | null {
    void width;
    if (!this.visible || !this.ready || this.points.length !== SAMPLES) return null;
    const end = this.points[SAMPLES - 1], tangent = end.clone().sub(this.points[SAMPLES - 3]).normalize();
    const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize().applyAxisAngle(tangent, this.roll);
    const mouth = end.clone().addScaledVector(tangent, (0.94 - NECK) * this.scale.value).addScaledVector(normal, 0.065 * this.scale.value);
    const ahead = mouth.clone().addScaledVector(tangent, this.width);
    mouth.project(this.camera); ahead.project(this.camera);
    const x = (mouth.x + 1) * this.vw / 2, y = (1 - mouth.y) * this.vh / 2;
    return { x, y, dir: Math.atan2((1 - ahead.y) * this.vh / 2 - y, (ahead.x + 1) * this.vw / 2 - x), k: this.width / 40 };
  }
  render() {
    this.group.visible = this.ready && this.visible;
    this.renderer.render(this.scene, this.camera);
  }
  release() {
    const canvas = this.renderer.domElement;
    setTimeout(() => {
      if (canvas.isConnected) return;
      this.disposed = true; instances.delete(canvas);
      this.group.traverse(node => {
        if (node instanceof THREE.Mesh) for (const material of Array.isArray(node.material) ? node.material : [node.material]) material.dispose();
      });
      // Source geometry/textures remain shared for the next route.
      this.curve.dispose(); this.environment.dispose();
      this.renderer.dispose(); this.renderer.forceContextLoss();
    }, 0);
  }
}
