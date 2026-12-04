import * as THREE from 'three';

/** Two pairs of small, three-clawed limbs carried by the animated body. */
export class RyuLimbs {
  private limbs: { group: THREE.Group; u: number; side: number }[] = [];
  constructor(parent: THREE.Group, skin: THREE.Material) {
    const claw = new THREE.MeshStandardMaterial({ color: '#efdfb9', roughness: 0.45 });
    for (const u of [0.4, 0.82]) for (const side of [-1, 1]) {
      const group = new THREE.Group(); group.matrixAutoUpdate = false; parent.add(group);
      const points = [new THREE.Vector3(0, 0, side * 0.3), new THREE.Vector3(-0.35, -0.5, side * 0.65), new THREE.Vector3(0.1, -0.95, side * 0.85)];
      const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 18, 0.13, 10, false), skin);
      arm.frustumCulled = false; group.add(arm);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), skin);
      palm.position.copy(points[2]); palm.scale.set(0.23, 0.16, 0.17); group.add(palm);
      for (let k = 0; k < 3; k++) {
        const z = side * 0.85 + (k - 1) * 0.14;
        const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.18, -0.95, z), new THREE.Vector3(0.4, -1.04, z), new THREE.Vector3(0.43, -1.22, z)]);
        const geometry = new THREE.TubeGeometry(curve, 12, 0.06, 8, false), position = geometry.attributes.position;
        for (let i = 0; i <= 12; i++) {
          const center = curve.getPointAt(i / 12), taper = 1 - i / 12 * 0.97;
          for (let j = 0; j <= 8; j++) { const index = i * 9 + j;
            position.setXYZ(index, center.x + (position.getX(index) - center.x) * taper,
              center.y + (position.getY(index) - center.y) * taper, center.z + (position.getZ(index) - center.z) * taper);
          }
        }
        geometry.computeVertexNormals(); group.add(new THREE.Mesh(geometry, claw));
      }
      this.limbs.push({ group, u, side });
    }
  }
  update(points: THREE.Vector3[], tangents: THREE.Vector3[], normals: THREE.Vector3[], sides: THREE.Vector3[], width: number, t: number) {
    for (const limb of this.limbs) {
      const i = Math.round(limb.u * (points.length - 1)), scale = width * 0.9;
      const x = tangents[i].clone().multiplyScalar(scale);
      const y = normals[i].clone().multiplyScalar(scale);
      const z = sides[i].clone().multiplyScalar(scale);
      const p = points[i].clone().addScaledVector(normals[i], -width * 0.12 + Math.sin(t * 1.5 + limb.side) * width * 0.025);
      limb.group.matrix.makeBasis(x, y, z).setPosition(p);
      limb.group.matrixWorldNeedsUpdate = true;
    }
  }
}
