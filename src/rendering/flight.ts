import { Spherical, Vector3 } from 'three';

export interface Obstacle {
  center: Vector3;
  radius: number;
}

/** Interpolate the view direction independently of the camera's world path.
 * Otherwise the flight arch can go straight over the interpolated target,
 * causing a sudden 180° yaw as OrbitControls restores its vertical axis. */
export class FlightAim {
  private start = new Spherical();
  private end = new Spherical();
  private offset = new Vector3();

  public plan(a: Vector3, from: Vector3, b: Vector3, to: Vector3): number {
    this.start.setFromVector3(this.offset.subVectors(a, from)).makeSafe();
    this.end.setFromVector3(this.offset.subVectors(b, to)).makeSafe();
    const angle = this.end.theta - this.start.theta;
    const yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
    this.end.theta = this.start.theta + yaw;
    return Math.hypot(yaw, this.end.phi - this.start.phi);
  }

  public apply(target: Vector3, camera: Vector3, t: number): void {
    const a = this.start, b = this.end;
    this.offset.setFromSphericalCoords(
      a.radius + t * (b.radius - a.radius),
      a.phi + t * (b.phi - a.phi),
      a.theta + t * (b.theta - a.theta),
    );
    target.subVectors(camera, this.offset);
  }
}

// Endpoints move with their targets. Express the control point as an offset
// from the midpoint so the arrival tangent follows that motion too.
export function flyPoint(out: Vector3, start: Vector3, end: Vector3, bend: Vector3, t: number): Vector3 {
  return out.lerpVectors(start, end, t).addScaledVector(bend, 4 * t * (1 - t));
}

/** Choose the shallowest clear flight arc. Test segments, including very small moons between samples. */
export function planFlight(start: Vector3, end: Vector3, obstacles: Obstacle[]): Vector3 {
  const point = new Vector3();
  const previous = new Vector3();
  const delta = new Vector3();
  const offset = new Vector3();
  const bend = new Vector3();
  const length = start.distanceTo(end);
  const lift = Math.min(18, length * 0.085);
  const axis = new Vector3().subVectors(end, start).normalize();
  const right = new Vector3().crossVectors(axis,
    Math.abs(axis.y) > 0.94 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)).normalize();
  const up = new Vector3().crossVectors(right, axis);
  const divisions = 36;

  const clear = () => {
    previous.copy(start);
    for (let j = 1; j <= divisions; j++) {
      flyPoint(point, start, end, bend, j / divisions);
      delta.subVectors(point, previous);
      const inv = 1 / Math.max(1e-12, delta.lengthSq());
      for (const { center, radius } of obstacles) {
        offset.subVectors(center, previous);
        const u = Math.max(0, Math.min(1, offset.dot(delta) * inv));
        offset.addScaledVector(delta, -u);
        if (offset.lengthSq() < radius * radius) return false;
      }
      previous.copy(point);
    }
    return true;
  };

  if (length < 1e-6) return bend;
  for (const height of [lift, 0, 0.18 * length, 0.33 * length, 0.56 * length, length]) {
    for (const angle of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1]) {
      bend.copy(up).multiplyScalar(height * Math.cos(angle * Math.PI))
        .addScaledVector(right, height * Math.sin(angle * Math.PI));
      if (clear()) return bend;
      if (height === 0) break;
    }
  }
  return bend.copy(up).multiplyScalar(lift);
}
