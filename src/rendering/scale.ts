import * as THREE from 'three';
import { CelestialBodySpec, Vec3 } from '../physics/ephemeris';
import { SimulationBody } from '../physics/integrator';

export type ScaleMode = 'observatory' | 'true_orbit' | 'true_size';

export const SCALE_MODE_META: Record<ScaleMode, { labelZh: string; labelEn: string; descZh: string }> = {
  observatory: {
    labelZh: '观星美学',
    labelEn: 'Observatory',
    descZh: '底层 100% 真实 AU 物理积分，视觉半径采用平滑幂律压缩，兼顾全景美感与精细天体观测。',
  },
  true_orbit: {
    labelZh: '真实轨道',
    labelEn: 'True Orbit',
    descZh: '1:1 严格线性天文单位 (AU) 轨道距离，直观感受内太阳系拥挤与外太阳系的广袤虚空。',
  },
  true_size: {
    labelZh: '真实尺寸',
    labelEn: 'True Size',
    descZh: '所有天体严格按真实物理半径比例呈现（太阳直径 = 109 倍地球直径），直观对比行星体量。',
  },
};

/**
 * Convert heliocentric AU radial distance to scene units while preserving exact 3D direction.
 */
export function mapHeliocentricDistance(rAU: number, mode: ScaleMode): number {
  if (rAU <= 1e-9) return 0;
  if (mode === 'true_orbit') {
    return rAU * 34.0;
  }
  if (mode === 'true_size') {
    // Smooth inner clearance ramp from 0 at r=0 (continuous for barycenter & solar wobble)
    // while keeping Mercury (0.387 AU -> ~25.8u) well clear of the Sun (radius 10.9u)
    const smoothClearance = 14.5 * (rAU / (rAU + 0.04));
    return smoothClearance + 16.5 * Math.pow(rAU, 0.54) + 4.8 * Math.log(1 + 2.0 * rAU);
  }
  // Observatory mode: graceful monotonic radial mapping
  return 16.0 * Math.pow(rAU, 0.52) + 4.5 * Math.log(1 + 2.2 * rAU);
}

/**
 * Map a 3D heliocentric position (in AU) to Three.js scene units.
 */
export function mapHeliocentricVec3(posAU: Vec3, mode: ScaleMode, out = new THREE.Vector3()): THREE.Vector3 {
  const r = Math.hypot(posAU.x, posAU.y, posAU.z);
  if (r < 1e-10) {
    return out.set(0, 0, 0);
  }
  const scaledR = mapHeliocentricDistance(r, mode);
  const k = scaledR / r;
  return out.set(posAU.x * k, posAU.y * k, posAU.z * k);
}

/**
 * Visual radius of each celestial body in scene units for the active scale mode.
 */
export function getBodyVisualRadius(spec: CelestialBodySpec, mode: ScaleMode): number {
  if (mode === 'true_size') {
    // True 1:1 physical radii scaled so Sun = 10.9 units, Earth = 0.10 units (ratio = 109.3)
    const EARTH_REF = 0.10;
    if (spec.category === 'comet') return 0.06;
    return Math.max(0.035, (spec.radiusKm / 6371.0) * EARTH_REF);
  }

  const sizeMult = mode === 'true_orbit' ? 0.62 : 1.0;

  if (spec.id === 'sun') return 4.6 * sizeMult;
  if (spec.category === 'comet') return 0.24 * sizeMult;
  if (spec.category === 'moon') {
    return THREE.MathUtils.clamp(0.18 + Math.pow(spec.radiusKm / 2634, 0.55) * 0.18, 0.16, 0.36) * sizeMult;
  }
  if (spec.category === 'custom') {
    return THREE.MathUtils.clamp(0.32 + Math.pow(spec.radiusKm / 6371, 0.42) * 0.55, 0.3, 1.95) * sizeMult;
  }

  // Planets & dwarf planet: smooth monotonic power law (Mercury 0.56 -> Earth 0.90 -> Jupiter 2.48)
  const relEarth = spec.radiusKm / 6371.0;
  return THREE.MathUtils.clamp(0.90 * Math.pow(relEarth, 0.42), 0.42, 2.52) * sizeMult;
}

/**
 * Compute scene position of a moon relative to its parent planet's rendered position.
 * Preserves true 3D orbital orientation, inclination, and eccentricity while keeping
 * moons outside their parent planet's rendered radius and ring system.
 */
export function mapMoonRelativeVec3(
  moon: SimulationBody,
  parentSpec: CelestialBodySpec,
  mode: ScaleMode,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const rel = moon.relPos;
  const rAU = Math.hypot(rel.x, rel.y, rel.z);
  if (rAU < 1e-12) return out.set(0, 0, 0);

  const parentR = getBodyVisualRadius(parentSpec, mode);
  const ringClearance = parentSpec.hasRings && parentSpec.ringOuterRatio ? parentR * parentSpec.ringOuterRatio : parentR;

  let scaledDist: number;
  if (mode === 'true_size') {
    // Mildly compressed lunar orbits around true-size parent so moons remain discoverable
    const baseClear = ringClearance + 0.35;
    scaledDist = baseClear + Math.pow(rAU / 0.00257, 0.72) * 0.85;
  } else {
    const baseClear = ringClearance + 0.95;
    // Maps Earth's Moon (~0.00257 AU) -> ~2.6u, Io (0.0028 AU) -> ~3.6u, Callisto (0.0126 AU) -> ~7.2u, Titan -> ~6.6u
    scaledDist = baseClear + Math.pow(rAU / 0.00257, 0.65) * 1.45;
  }

  const k = scaledDist / rAU;
  return out.set(rel.x * k, rel.y * k, rel.z * k);
}

/**
 * Ideal camera inspection distance when focusing a celestial body.
 */
export function getFocusCameraDistance(spec: CelestialBodySpec, mode: ScaleMode): number {
  const r = getBodyVisualRadius(spec, mode);
  if (spec.id === 'sun') return Math.max(20, r * 4.6);
  if (spec.hasRings) return Math.max(4.5, r * 6.2);
  if (spec.category === 'comet') return Math.max(4.5, r * 14.0);
  if (spec.category === 'moon') return Math.max(1.2, r * 5.2);
  return Math.max(1.4, r * 4.4);
}
