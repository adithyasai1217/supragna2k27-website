import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Dragon3D } from '../dragon/dragon3d';
import './intro.css';

function radialTexture(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(205, 190, 20, 256, 256, 256);
  stops.forEach(([o, col]) => r.addColorStop(o, col));
  g.fillStyle = r;
  g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Intro: the crimson sun rises behind the torii (no dragon here). Enter: we fly through the gate.
 */
export default function Intro({ onEnter, onDone }: { onEnter: () => void; onDone: () => void }) {
  const gl = useRef<HTMLCanvasElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const leaveAt = useRef(0);

  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    btn.current?.focus({ preventScroll: true });
    return () => { document.documentElement.style.overflow = ''; };
  }, []);

  useEffect(() => {
    const c = gl.current!;
    let d3: Dragon3D;
    try { d3 = Dragon3D.for(c, false); }
    catch { c.parentElement?.classList.add('in-no-gl'); return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // stage props live in the same 3D scene as the dragon, so depth decides what is in front
    const props = new THREE.Group();
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: radialTexture([[0, 'rgba(194,22,31,0.55)'], [0.5, 'rgba(194,22,31,0.18)'], [1, 'rgba(194,22,31,0)']]),
      transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    }));
    const sun = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshBasicMaterial({
      map: radialTexture([[0, '#e2392f'], [0.45, '#b3121f'], [1, '#6d0b12']]), toneMapped: false,
    }));
    const toriiTex = new THREE.TextureLoader().load('/images/torii.svg');
    toriiTex.colorSpace = THREE.SRGBColorSpace;
    toriiTex.anisotropy = 4;
    const torii = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.3), new THREE.MeshBasicMaterial({ map: toriiTex, transparent: true, alphaTest: 0.4, toneMapped: false }));
    props.add(glow, sun, torii);
    d3.scene.add(props);

    let raf = 0, vw = 0, vh = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      const w = c.clientWidth, h = c.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w !== vw || h !== vh) {
        vw = w; vh = h;
        d3.resize(vw, vh, Math.min(dpr, 1.75));
      }
      const t = reduce ? 2 : (now - t0) / 1000;
      const out = leaveAt.current ? Math.min(1, (now - leaveAt.current) / 1300) : 0;
      const ease = 1 - (1 - (reduce ? 1 : Math.min(1, t / 1.8))) ** 3;

      // sun rising behind the gate
      const R0 = Math.min(vw * 0.34, vh * 0.27, 280), R = R0 * (1 + out * out * 5);
      const cx = vw / 2, scy = vh * 0.36 + (1 - ease) * vh * 0.35;
      // the gate frames the intro; on Enter we fly through its opening
      const tw0 = vw > vh ? Math.min(vw * 0.72, vh * 1.3) : vw * 1.04;
      const tw = tw0 * (1 + out ** 2.2 * 9);
      const ay = vh * 0.11 + tw0 * 1.3 * 0.42;
      const grow = 1 + out * out * 2;
      const Rz = R0 * 1.1 * grow;
      const camD = d3.camera.position.z;
      const place = (o: THREE.Object3D, sx: number, sy: number, z: number, w: number, h: number) => {
        const f = (camD - z) / camD; // pushed back in depth, then scaled so it looks where and how big it was
        o.position.set(vw / 2 + (sx - vw / 2) * f, -(vh / 2 + (sy - vh / 2) * f), z);
        o.scale.set(w * f, h * f, 1);
      };
      place(sun, cx, scy, -(Rz + 60), R, R);
      place(glow, cx, scy, -(Rz + 90), R * 4, R * 4);
      place(torii, cx, ay - tw * 1.3 * 0.42 + tw * 0.65, 0, tw, tw);
      (torii.material as THREE.MeshBasicMaterial).opacity = Math.min(1, Math.max(0, (t - 0.3) / 1)) * (1 - out);

      // no dragon on the intro: just the sun rising behind the gate
      d3.visible = false;
      d3.render();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      d3.scene.remove(props);
      props.traverse(node => {
        if (node instanceof THREE.Mesh) {
          node.geometry.dispose();
          const material = node.material as THREE.MeshBasicMaterial;
          material.map?.dispose(); material.dispose();
        }
      });
      d3.release();
    };
  }, []);

  const enter = () => {
    if (leaving) return;
    onEnter();
    leaveAt.current = performance.now();
    setLeaving(true);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(onDone, reduce ? 300 : 1500);
  };

  return (
    <div className={`in ${leaving ? 'is-leaving' : ''}`} role="dialog" aria-modal="true" aria-label="SUPRAGNA 2K27">
      <canvas ref={gl} className="in-canvas" aria-hidden="true" />
      <p className="in-vertical kanji" aria-hidden="true">スプラグナ 二〇二七</p>
      <div className="in-copy">
        <p className="eyebrow both">Siddhartha Academy of Higher Education</p>
        <p className="in-title">SUPRAGNA <span className="gold-text">2K27</span></p>
        <p className="in-date">19 &amp; 20 February 2027 · Vijayawada</p>
        <button ref={btn} className="in-seal" onClick={enter}>
          <span className="kanji" aria-hidden="true">入</span>
          <span>Enter</span>
        </button>
      </div>
    </div>
  );
}
