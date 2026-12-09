import assetManifest from '../../public/models/adaptive/manifest.json';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RYU, RyuPose, usableSpine, type RigPoint } from './rigPose';
import { scrollBodyLength } from './spineLength';
import { GRAPHICS, GraphicsCadence, graphics, graphicsAvailable } from './graphicsQuality';
import type { Mouth } from './draw';

export type P3 = RigPoint;
const instances = new WeakMap<HTMLCanvasElement, Dragon3D>();
let model: Promise<GLTF> | undefined;
let download: Promise<ArrayBuffer> | undefined;
const modelFile = () => {
  const tier = graphics().assetTier;
  return tier === 'high' ? 'red-chinese-dragon.glb?v=face-6' : `adaptive/red-dragon-${tier}.glb?v=${assetManifest.tiers[tier].sha256.slice(0, 12)}`;
};
/** Only the selected variant downloads. Prewarming bytes never creates a renderer or clone. */
export function preloadDragon() {
  if (!graphicsAvailable()) return Promise.reject(new Error('WebGL2 unavailable'));
  return download ??= new THREE.FileLoader().setResponseType('arraybuffer')
    .loadAsync(`${import.meta.env.BASE_URL}models/${modelFile()}`).then(value => value as ArrayBuffer)
    .catch(error => { download = undefined; throw error; });
}
export function loadDragon() {
  if (!model) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    model = preloadDragon().then(bytes => loader.parseAsync(bytes, `${import.meta.env.BASE_URL}models/`))
      .then(gltf => { gltf.scene.updateMatrixWorld(true); return gltf; })
      .catch(error => { model = undefined; throw error; });
  }
  return model;
}
/** Desktop flight waits for the renderer's shared parse, not only the downloaded bytes. */
export function prepareDragon() {
  return preloadDragon().then(() => {
    if (!model) throw new Error('Dragon renderer not ready');
    return model;
  });
}
export const headReach = (width: number) => width * 3;

export class Dragon3D {
  static tryFor(canvas: HTMLCanvasElement) {
    try { return Dragon3D.for(canvas); }
    catch { canvas.dataset.dragonState = 'unavailable'; return null; }
  }
  static for(canvas: HTMLCanvasElement, loadModel = true) {
    let dragon = instances.get(canvas);
    if (!dragon) instances.set(canvas, dragon = new Dragon3D(canvas, loadModel));
    return dragon;
  }
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(28, 1, 10, 20000);
  ready = false;
  visible = false;
  private actor?: THREE.Object3D;
  private pose?: RyuPose;
  private points: P3[] = [];
  private width = 40;
  private flight = false;
  private profileStart?: number;
  private travelSpeed?: number;
  private budget = new GraphicsCadence();
  private requestedDpr = 1;
  private appliedDpr = 0;
  private vw = 1;
  private vh = 1;
  private disposed = false;
  private lastFrame = performance.now();
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private environment: THREE.WebGLRenderTarget;
  private contextLost = false;
  private renderedVisible = false;
  private motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  private onMotionChange = () => { this.reduced = this.motionQuery.matches; };
  private onContextLost = (event: Event) => {
    event.preventDefault(); this.contextLost = true;
    this.renderer.domElement.dataset.dragonState = 'lost';
    this.renderer.domElement.style.visibility = 'hidden';
    this.renderer.domElement.dispatchEvent(new Event('dragonerror'));
  };
  private onContextRestored = () => {
    this.contextLost = false; this.lastFrame = performance.now();
    this.renderer.domElement.dataset.dragonState = this.ready ? 'ready' : 'loading';
    this.renderer.domElement.style.visibility = '';
    this.renderer.domElement.dispatchEvent(new Event('dragonready'));
  };

  constructor(canvas: HTMLCanvasElement, loadModel = true) {
    canvas.dataset.dragonState = 'loading';
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    this.motionQuery.addEventListener('change', this.onMotionChange);
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer), room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.04);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.4;
    room.dispose(); pmrem.dispose();
    this.scene.add(new THREE.HemisphereLight(0xfff5e8, 0x342428, 1));
    const key = new THREE.DirectionalLight(0xfff3df, 2);
    key.position.set(-0.5, 1, 2); this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.7);
    fill.position.set(1, -0.3, 1); this.scene.add(fill);
    canvas.dataset.graphicsAsset = graphics().assetTier;
    if (loadModel) void loadDragon().then(source => {
      if (this.disposed) return;
      this.actor = clone(source.scene);
      this.actor.traverse(node => { if (node instanceof THREE.Mesh) node.frustumCulled = false; });
      this.scene.add(this.actor);
      this.pose = new RyuPose(this.actor, source.animations);
      this.ready = true;
      canvas.dataset.dragonState = 'ready';
      canvas.dispatchEvent(new Event('dragonready'));
    }).catch(() => { canvas.dataset.dragonState = 'failed'; canvas.dispatchEvent(new Event('dragonerror')); });
  }
  // Scrolling uses the current model proportions; the authored transition retains its existing spacing.
  lengthFor(width: number, scrolling = false) { return scrolling ? scrollBodyLength(width) : width * (RYU.neck - RYU.tail) / RYU.width * RYU.lengthScale; }
  jawOpen() { return this.pose?.jawOpen(this.reduced) ?? 0.18; }
  resize(width: number, height: number, dpr: number) {
    if (![width, height].every(value => Number.isFinite(value) && value > 0)) return;
    if (!Number.isFinite(dpr) || dpr <= 0) dpr = 1;
    this.requestedDpr = dpr;
    const ratio = Math.min(dpr, GRAPHICS[graphics().tier].maxDpr);
    if (this.vw === width && this.vh === height && this.appliedDpr === ratio) return;
    this.vw = width; this.vh = height; this.appliedDpr = ratio;
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(width, height, false);
    const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camera.aspect = width / height;
    this.camera.position.set(width / 2, -height / 2, distance);
    this.camera.near = distance * 0.05; this.camera.far = distance * 4;
    this.camera.lookAt(width / 2, -height / 2, 0); this.camera.updateProjectionMatrix();
  }
  setSpine(points: P3[], bodyWidth?: number, profileStart?: number, travelSpeed?: number) {
    if (!usableSpine(points, bodyWidth)) {
      this.visible = false;
      this.points = [];
      return;
    }
    this.visible = points.length > 1;
    this.points = points;
    this.profileStart = profileStart;
    this.travelSpeed = travelSpeed;
    this.flight = bodyWidth === undefined;
    if (bodyWidth !== undefined) this.width = bodyWidth;
    else {
      let length = 0;
      for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y, points[i].z - points[i - 1].z);
      this.width = length * RYU.width / (RYU.neck - RYU.tail) / RYU.lengthScale;
    }
  }
  mouth(width: number): Mouth | null {
    void width;
    if (!this.visible || !this.pose) return null;
    const { position, direction } = this.pose.mouth();
    const mouth = position.clone().project(this.camera);
    const ahead = position.clone().addScaledVector(direction, this.width).project(this.camera);
    const x = (mouth.x + 1) * this.vw / 2, y = (1 - mouth.y) * this.vh / 2;
    return { x, y, dir: Math.atan2((1 - ahead.y) * this.vh / 2 - y, (ahead.x + 1) * this.vw / 2 - x), k: this.width * RYU.crimsonSize / 40 };
  }
  render(frameTime = performance.now()) {
    if (this.disposed || this.contextLost || document.hidden) return;
    if (!this.ready || !this.visible || this.points.length < 2) {
      if (this.renderedVisible) this.renderer.clear();
      this.renderedVisible = false;
      this.budget.reset();
      return;
    }
    const now = frameTime;
    if (this.renderedVisible && !this.budget.take(now, GRAPHICS[graphics().tier].fps)) return;
    if (this.appliedDpr !== Math.min(this.requestedDpr, GRAPHICS[graphics().tier].maxDpr)) this.resize(this.vw, this.vh, this.requestedDpr);
    const interval = now - this.lastFrame;
    const dt = Math.min(0.1, interval / 1000);
    const started = performance.now();
    this.lastFrame = now;
    if (this.actor) this.actor.visible = this.visible && this.points.length > 1;
    if (this.visible && this.points.length > 1) this.pose?.update(this.points, this.width, dt, this.reduced, this.flight, this.profileStart, this.travelSpeed);
    this.renderer.render(this.scene, this.camera);
    graphics().observe(interval, performance.now() - started, now);
    this.renderer.domElement.dataset.graphicsTier = graphics().tier;
    this.renderedVisible = true;
  }
  release() {
    const canvas = this.renderer.domElement;
    setTimeout(() => {
      if (canvas.isConnected) return;
      this.disposed = true; instances.delete(canvas); this.pose?.dispose();
      canvas.removeEventListener('webglcontextlost', this.onContextLost);
      canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
      this.motionQuery.removeEventListener('change', this.onMotionChange);
      this.actor?.traverse(node => { if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose(); });
      // Geometry, materials and source textures remain shared between routes.
      this.environment.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss();
    }, 0);
  }
}
