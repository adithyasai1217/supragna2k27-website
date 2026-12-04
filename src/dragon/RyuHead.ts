import * as THREE from 'three';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Sculpted, layered head based on the dragon in the SUPRAGNA crest. */
export class RyuHead {
  private locks: { mesh: THREE.Mesh; phase: number; rotation: number }[] = [];

  constructor(root: THREE.Group, jaw: THREE.Group, skin: THREE.Material) {
    const red = new THREE.MeshPhysicalMaterial({ color: '#b51b23', roughness: 0.4, clearcoat: 0.3 });
    const ivory = new THREE.MeshPhysicalMaterial({ color: '#f7e6c5', roughness: 0.43, clearcoat: 0.2 });
    const hairShade = new THREE.MeshStandardMaterial({ color: '#d4b88c', roughness: 0.55 });
    const gold = new THREE.MeshPhysicalMaterial({ color: '#cbaa64', metalness: 0.35, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: '#240308', roughness: 0.7 });
    const mouth = new THREE.MeshStandardMaterial({ color: '#650b18', roughness: 0.62 });
    const eye = new THREE.MeshStandardMaterial({ color: '#fff3ca', emissive: '#ffbc46', emissiveIntensity: 2 });
    const sphere = new THREE.SphereGeometry(1, 28, 20);
    const ellipsoid = (p: number[], scale: number[], mat: THREE.Material, parent = root) => {
      const mesh = new THREE.Mesh(sphere, mat);
      mesh.position.set(p[0], p[1], p[2]); mesh.scale.set(scale[0], scale[1], scale[2]);
      mesh.frustumCulled = false; parent.add(mesh); return mesh;
    };
    const sweep = (points: THREE.Vector3[], radius: number, mat: THREE.Material, parent = root, flatten = 1) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = new THREE.TubeGeometry(curve, 28, 1, 10, false);
      const positions = geo.attributes.position;
      for (let i = 0; i <= 28; i++) {
        const t = i / 28, center = curve.getPointAt(t);
        const r = radius * Math.pow(1 - t, 0.7) + 0.001;
        for (let j = 0; j <= 10; j++) {
          const k = i * 11 + j;
          positions.setXYZ(k, center.x + (positions.getX(k) - center.x) * r,
            center.y + (positions.getY(k) - center.y) * r,
            center.z + (positions.getZ(k) - center.z) * r * flatten);
        }
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; parent.add(mesh); return mesh;
    };

    // High cheekbones and a compact muzzle replace the former single tapered snout.
    ellipsoid([-0.16, 0.2, 0], [0.72, 0.6, 0.55], skin);
    ellipsoid([0.43, 0.28, 0], [0.55, 0.38, 0.45], skin);
    ellipsoid([0.98, 0.08, 0], [0.57, 0.24, 0.33], red);
    ellipsoid([1.37, 0.18, 0], [0.25, 0.23, 0.36], red);
    ellipsoid([0.85, -0.13, 0], [0.64, 0.09, 0.31], dark);

    for (const side of [-1, 1]) {
      ellipsoid([0.02, 0.01, side * 0.45], [0.42, 0.3, 0.2], skin);
      const socket = ellipsoid([0.43, 0.36, side * 0.43], [0.29, 0.18, 0.1], dark);
      socket.rotation.z = -0.2;
      const iris = ellipsoid([0.48, 0.37, side * 0.51], [0.18, 0.085, 0.04], eye);
      iris.rotation.z = -0.18;
      ellipsoid([0.51, 0.37, side * 0.547], [0.016, 0.065, 0.012], dark);
      // Angular crimson brow and ivory lip line frame the eye and open mouth.
      sweep([v(0.75, 0.46, side * 0.43), v(0.4, 0.62, side * 0.51), v(-0.06, 0.67, side * 0.57), v(-0.5, 0.86, side * 0.55)], 0.14, red);
      sweep([v(1.55, 0.06, side * 0.26), v(1.13, -0.1, side * 0.36), v(0.6, -0.16, side * 0.4), v(0.12, -0.05, side * 0.47)], 0.065, ivory);
      ellipsoid([1.48, 0.25, side * 0.22], [0.08, 0.045, 0.035], dark);

      // Slim antlers sweep behind the crown, with short natural branches.
      sweep([v(-0.22, 0.64, side * 0.3), v(-0.65, 1.0, side * 0.42), v(-1.4, 1.17, side * 0.53), v(-1.95, 1.6, side * 0.58)], 0.12, gold);
      sweep([v(-0.88, 1.08, side * 0.46), v(-1.06, 1.43, side * 0.5), v(-0.98, 1.69, side * 0.52)], 0.065, gold);
      // Visible swept ear, rather than an oval gold cheek plate.
      sweep([v(-0.3, 0.3, side * 0.48), v(-0.68, 0.49, side * 0.7), v(-1.0, 0.67, side * 0.8)], 0.2, red, root, 0.45);

      // Layered solid locks have rounded volume and taper into fine, curled tips.
      for (let k = 0; k < 16; k++) {
        const row = k % 4, tier = Math.floor(k / 4);
        const x = -0.35 - tier * 0.19, y = 0.6 - row * 0.24;
        const z = side * (0.38 + row * 0.055 + tier * 0.03);
        const length = 1.45 + tier * 0.23 + row * 0.1;
        const lift = 0.42 - row * 0.29;
        const mesh = sweep([v(x, y, z), v(x - 0.5, y + lift * 0.6, z + side * 0.16),
          v(x - length * 0.78, y + lift - 0.12, z + side * 0.23),
          v(x - length, y + lift + 0.17, z + side * 0.16)], 0.14 + (k % 3) * 0.025,
        k % 9 === 0 ? red : k % 5 === 0 ? hairShade : ivory, root, 0.6);
        this.locks.push({ mesh, phase: k * 0.7 + side, rotation: mesh.rotation.z });
        // Fine recessed-looking strands give each lock a direction and layered edge.
        if (k % 2 === 0) sweep([v(x, y + 0.06, z + side * 0.09), v(x - 0.6, y + lift * 0.7 + 0.06, z + side * 0.21),
          v(x - length * 0.9, y + lift + 0.08, z + side * 0.18)], 0.012, gold);
      }
      // Delicate forward whiskers curl upward instead of merging into the hair.
      sweep([v(1.35, 0.16, side * 0.32), v(1.9, 0.34, side * 0.5), v(2.0, 0.9, side * 0.52),
        v(1.55, 1.1, side * 0.48), v(1.34, 0.88, side * 0.45)], 0.024, gold);
    }

    jaw.position.set(0.02, -0.2, 0); root.add(jaw);
    ellipsoid([0.57, -0.1, 0], [0.73, 0.17, 0.32], red, jaw);
    ellipsoid([0.68, 0.015, 0], [0.6, 0.055, 0.28], mouth, jaw);
    for (const side of [-1, 1]) {
      sweep([v(1.23, 0.02, side * 0.2), v(0.8, -0.01, side * 0.32), v(0.23, -0.02, side * 0.34)], 0.055, ivory, jaw);
      for (let k = 0; k < 8; k++) {
        const x = 0.28 + k * 0.145, z = side * (0.32 - k * 0.012);
        const fang = k === 6, length = fang ? 0.37 : 0.11 + (k % 2) * 0.025;
        sweep([v(x, -0.1, z), v(x + 0.025, -0.1 - length * 0.65, z), v(x - 0.07, -0.1 - length, z)], fang ? 0.07 : 0.034, ivory);
        sweep([v(x - 0.07, 0.04, z), v(x - 0.04, 0.14, z), v(x + 0.01, 0.2, z)], 0.035, ivory, jaw);
      }
      for (let k = 0; k < 5; k++) {
        sweep([v(0.45 + k * 0.12, -0.15, side * 0.16), v(0.1 + k * 0.11, -0.5, side * 0.24),
          v(-0.25 + k * 0.1, -0.65, side * 0.2)], 0.07, ivory, jaw, 0.6);
      }
    }
  }

  animate(t: number) {
    for (const { mesh, phase, rotation } of this.locks) {
      mesh.rotation.z = rotation + Math.sin(t * 1.6 + phase) * 0.018;
    }
  }
}
