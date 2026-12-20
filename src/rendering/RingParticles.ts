import * as THREE from 'three';
import { J2000_JD, TWO_PI } from '../physics/constants';
import type { CelestialBodySpec } from '../physics/ephemeris';
import { EQUATOR_KM, ringMotion } from '../physics/rings';
import { createRingParticlesMaterial } from './shaders';

/** Select radii from the visible bands themselves, including their gaps.
 * Diffuse rings without a texture use a uniform radial distribution. */
function radialSampler(profile?: THREE.DataTexture): (sample: number) => number {
  if (!profile) return t => t;
  const { width, data } = profile.image;
  if (!(data instanceof Uint8Array)) throw Error('Expected a byte RGBA ring profile');
  const cumulative = new Float64Array(width);
  let total = 0;
  for (let i = 0; i < width; i++) {
    total += data[4 * i + 3];
    cumulative[i] = total;
  }
  return t => {
    const target = t * total;
    let low = 0, high = width - 1;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (cumulative[middle] > target) high = middle;
      else low = middle + 1;
    }
    return (low + 0.5) / width;
  };
}

export class RingParticles extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  private epoch = NaN;
  private rate: number;
  private initial: Float32Array;
  private angles: THREE.BufferAttribute;
  private radii: Float32Array;

  constructor(
    spec: CelestialBodySpec, count: number, inner: number, outer: number, color: string,
    opacity: number, profile?: THREE.DataTexture,
  ) {
    super(new THREE.BufferGeometry(), createRingParticlesMaterial(color, opacity));
    this.frustumCulled = false;
    this.userData.isFx = true;
    this.initial = new Float32Array(count);
    this.radii = new Float32Array(count);
    this.angles = new THREE.BufferAttribute(new Float32Array(count), 1);
    this.rate = ringMotion(spec.massSolar, EQUATOR_KM[spec.id], spec.rotationPeriodHours);

    const heights = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    let seed = 884213 + count;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const sample = radialSampler(profile);
    for (let i = 0; i < count; i++) {
      this.radii[i] = inner + sample(rand()) * (outer - inner);
      this.initial[i] = rand() * TWO_PI;
      heights[i] = (rand() - 0.5) * (profile ? 0.002 : 0.016);
      sizes[i] = 1.1 + Math.pow(rand(), 2.2) * 2.8;
      phases[i] = rand() * TWO_PI;
    }
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.geometry.setAttribute('aRadius', new THREE.BufferAttribute(this.radii, 1));
    this.geometry.setAttribute('aAngle', this.angles);
    this.geometry.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  }

  public update(jd: number, sun: THREE.Vector3, center: THREE.Vector3, radius: number): void {
    // Rebase the long-term angle in double precision. The GPU only sees the
    // phase of a short interval, even when scrubbing across multiple centuries.
    const days = jd - J2000_JD;
    const epoch = 32 * Math.floor(days / 32);
    if (epoch !== this.epoch) {
      this.epoch = epoch;
      for (let i = 0; i < this.radii.length; i++) {
        this.angles.setX(i, (this.initial[i] + this.rate * epoch / this.radii[i] ** 1.5) % TWO_PI);
      }
      this.angles.needsUpdate = true;
    }
    const u = this.material.uniforms;
    u.uOrbitPhase.value = this.rate * (days - epoch);
    u.uSunPosition.value.copy(sun);
    u.uPlanetPosition.value.copy(center);
    u.uPlanetRadius.value = radius;
  }
}
