import * as THREE from 'three';
import { mapHeliocentricVec3, type ScaleMode } from './scale';
import type { Vec3 } from '../physics/ephemeris';

function path(color: number, dashed = false) {
  const style = { color, transparent: true, depthWrite: false, opacity: 0.85 };
  const material = dashed
    ? new THREE.LineDashedMaterial({ ...style, dashSize: 0.86, gapSize: 0.62 })
    : new THREE.LineBasicMaterial(style);
  const geometry = new THREE.BufferGeometry();
  const capacity = 1200;
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage));
  if (dashed) geometry.setAttribute('lineDistance', new THREE.BufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage));
  geometry.setDrawRange(0, 0);
  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;
  return line;
}

function bead(color: number) {
  return new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color }));
}

/** Reusable scene-space instruments, separate from the physical simulation. */
export class Overlays {
  public experiment = new THREE.Group();
  public ruler = new THREE.Group();
  private forecast = path(0xffc983, true);
  private trail = path(0x6ffaff);
  private previous = path(0x9587f7, true);
  private injection = bead(0xffcd72);
  private probe = bead(0x85ffff);
  private light = bead(0xffe7bd);
  private beam = path(0xffd592);
  private scratch = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.experiment.add(this.forecast, this.trail, this.previous, this.injection, this.probe);
    this.previous.material.opacity = 0.5;
    this.ruler.add(this.beam, this.light);
    this.experiment.visible = this.ruler.visible = false;
    scene.add(this.experiment, this.ruler);
  }

  public predict(points: Vec3[], mode: ScaleMode, previous: Vec3[] = []): void {
    this.experiment.visible = true;
    this.updatePath(this.forecast, points, mode);
    this.updatePath(this.previous, previous, mode);
    this.injection.position.copy(mapHeliocentricVec3(points[0], mode, this.scratch));
    this.injection.scale.setScalar(0.52);
    this.track([], mode);
  }

  public track(points: Vec3[], mode: ScaleMode): void {
    this.updatePath(this.trail, points, mode);
    this.probe.visible = points.length > 0;
    if (this.probe.visible) {
      this.probe.position.copy(this.scratch);
      this.probe.scale.setScalar(0.61);
    }
  }

  private updatePath(line: THREE.Line, points: Vec3[], mode: ScaleMode): void {
    const coords = line.geometry.getAttribute('position');
    const lengths = line.geometry.getAttribute('lineDistance');
    let accumulated = 0;
    const n = Math.min(coords.count, points.length);
    for (let i = 0; i < n; i++) {
      const p = mapHeliocentricVec3(points[i], mode, this.scratch);
      coords.setXYZ(i, p.x, p.y, p.z);
      if (lengths) {
        if (i) accumulated += Math.hypot(p.x - coords.getX(i - 1), p.y - coords.getY(i - 1), p.z - coords.getZ(i - 1));
        lengths.setX(i, accumulated);
      }
    }
    coords.needsUpdate = true;
    line.geometry.setDrawRange(0, n);
    if (lengths) lengths.needsUpdate = true;
  }

  public measure(a: THREE.Vector3, b: THREE.Vector3, time: number, distance: number): void {
    const pos = this.beam.geometry.getAttribute('position');
    pos.setXYZ(0, a.x, a.y, a.z);
    pos.setXYZ(1, b.x, b.y, b.z);
    pos.needsUpdate = true;
    this.beam.geometry.setDrawRange(0, 2);
    this.light.position.lerpVectors(a, b, time % 1);
    this.light.scale.setScalar(distance * 0.0038);
    this.ruler.visible = true;
  }
}
