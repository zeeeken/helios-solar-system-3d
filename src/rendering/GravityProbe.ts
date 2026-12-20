import * as THREE from 'three';
import { mapHeliocentricDistance, radialDistanceAU, type ScaleMode } from './scale';

/** A movable marker on the illustrative well. Only the horizontal distance
 * is converted into AU. The depth of the mesh never enters the readout. */
export class GravityProbe {
  private group = new THREE.Group();
  private pin = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.37, 0.66) }));
  private collar = new THREE.Mesh(new THREE.RingGeometry(0.87, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0xffdf99, transparent: true, depthWrite: false }));
  private guide = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]),
    new THREE.LineBasicMaterial({ color: 0xffd187, transparent: true, opacity: 0.82, depthWrite: false }),
  );
  private point = new THREE.Vector3();
  private azimuth = 0.19;
  public radiusAU = 1;
  public onPick?: (hit: boolean) => void;

  constructor(scene: THREE.Scene, private field: THREE.ShaderMaterial) {
    this.group.add(this.pin, this.collar, this.guide);
    this.group.visible = false;
    scene.add(this.group);
  }

  get active(): boolean { return this.group.visible; }
  set active(value: boolean) {
    this.group.visible = value;
    if (!value) this.field.uniforms.uProbeRadius.value = -1;
  }

  public preset(radius: number): void {
    this.radiusAU = radius;
    this.azimuth = 0.19;
  }

  /** Match the height calculation in createGravityWellMaterial. */
  private height(x: number, z: number): number {
    const u = this.field.uniforms;
    const bodies: THREE.Vector3[] = u.uSourcesPos.value;
    const center = bodies[0];
    const soft = u.uSoftening.value;
    let depth = u.uDepth.value * soft / Math.hypot(x - center.x, z - center.z, soft);
    for (let i = 1; i < u.uSourceCount.value; i++) {
      const weight = u.uSourcesWeight.value[i];
      const spread = 1.28 + weight * 0.21;
      depth += weight * spread / Math.hypot(x - bodies[i].x, z - bodies[i].z, spread);
    }
    return center.y - 2.15 - depth * u.uStretch.value;
  }

  // The GPU displaces the mesh. Intersect the actual height field rather
  // than asking the raycaster to hit its undeformed buffer geometry.
  public pick(ray: THREE.Ray, mode: ScaleMode): void {
    const u = this.field.uniforms;
    const origin: THREE.Vector3 = u.uSourcesPos.value[0];
    const radius: number = u.uMaxRadius.value;
    const closest = ray.direction.dot(this.point.subVectors(origin, ray.origin));
    const start = Math.max(0, closest - radius - 90);
    const stop = closest + radius + 90;
    const step = Math.max(0.25, (stop - start) / 640);
    const difference = (t: number) => {
      const p = ray.at(t, this.point);
      return p.y - this.height(p.x, p.z);
    };
    let before = difference(start);
    for (let t = start + step; t <= stop; t += step) {
      const after = difference(t);
      if (before * after <= 0) {
        let a = t - step, b = t;
        for (let i = 0; i < 18; i++) {
          const mid = (a + b) / 2;
          if (before * difference(mid) <= 0) b = mid;
          else a = mid;
        }
        const p = ray.at((a + b) / 2, this.point).sub(origin);
        const r = Math.hypot(p.x, p.z);
        if (r <= radius * 0.90) {
          this.radiusAU = Math.max(0.1, radialDistanceAU(r, mode));
          this.azimuth = Math.atan2(p.z, p.x);
          this.onPick?.(true);
          return;
        }
      }
      before = after;
    }
    this.onPick?.(false);
  }

  public update(mode: ScaleMode, camera: THREE.PerspectiveCamera, viewHeight: number): void {
    if (!this.active) return;
    const u = this.field.uniforms;
    const center: THREE.Vector3 = u.uSourcesPos.value[0];
    const radius = mapHeliocentricDistance(this.radiusAU, mode);
    u.uProbeRadius.value = radius;
    const x = Math.cos(this.azimuth) * radius + center.x, z = Math.sin(this.azimuth) * radius + center.z;
    this.group.position.set(x, this.height(x, z), z);
    this.guide.scale.y = center.y - this.group.position.y;
    this.collar.quaternion.copy(camera.quaternion);
    const unit = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(this.group.position)
      / (camera.zoom * Math.max(1, viewHeight));
    this.pin.scale.setScalar(unit * 3.8);
    this.collar.scale.setScalar(unit * 9);
  }
}
