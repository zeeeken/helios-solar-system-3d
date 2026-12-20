import { AU_IN_KM, G_ASTRO } from './constants';

// Equatorial radii in km (JPL physical parameters). A render unit in a
// ringed planet's local space is its equatorial, not its polar, radius.
export const EQUATOR_KM: Record<string, number> = {
  jupiter: 71492, saturn: 60268, uranus: 25559, neptune: 24764,
};

export function ringMotion(massSolar: number, radiusKm: number, rotationHours: number): number {
  // World +Y is the ecliptic pole, +Z points towards negative ecliptic Y.
  return -Math.sign(rotationHours) * Math.sqrt(G_ASTRO * massSolar / (radiusKm / AU_IN_KM) ** 3);
}

// Major boundaries in km from the PDS Ring-Moon Systems Node tables.
// The optical depths are representative. Narrow ring widths on Uranus
// are enlarged to keep the bands visible at interactive resolutions.
const uranusBands = [
  [41838, 57, 0.22, '6 号环'], [42234, 70, 0.29, '5 号环'], [42571, 60, 0.23, '4 号环'],
  [44718, 100, 0.39, 'α 环'], [45661, 96, 0.30, 'β 环'], [47176, 59, 0.27, 'η 环'],
  [47627, 63, 0.31, 'γ 环'], [48300, 75, 0.44, 'δ 环'], [50024, 40, 0.12, 'λ 环'], [51149, 121, 0.92, 'ε 环'],
] as const;

export function ringName(planet: string, r: number): string {
  if (planet === 'uranus') {
    if (r < 41350) return 'ζ 环';
    const band = uranusBands.find(([center, width]) => Math.abs(center - r) < 1.7 * width);
    return band?.[3] ?? '环间区域';
  }
  if (r < 74491) return 'D 环';
  if (r < 91975) return 'C 环';
  if (r < 117570) return 'B 环';
  if (r < 122050) return '卡西尼缝';
  if (r >= 133423 && r < 133745) return '恩克缝';
  if (r >= 136487 && r < 136522) return '基勒缝';
  if (r < 136770) return 'A 环';
  if (r < 139826) return '罗希区';
  return 'F 环';
}

export function uranusDepth(r: number): number {
  let depth = 0.009 * Math.exp(-(((r - 39600) / 1550) ** 2));
  for (const [center, width, tau] of uranusBands) {
    const d = (r - center) / width;
    if (Math.abs(d) < 3) depth += tau * Math.exp(-d * d);
  }
  return depth;
}

export function saturnDepth(r: number, ripple = 0): number {
  if (r < 74491) return 0.001;
  if (r < 91975) {
    if (r >= 77748 && r < 77926) return r >= 77867 && r < 77890 ? 3 : 0;
    if (r >= 87343 && r < 87610) return r >= 87480 && r < 87539 ? 1.5 : 0;
    const plateau = r > 83800 && Math.sin(r / 226) > 0.37 ? 0.11 : 0;
    return 0.115 + 0.077 * ripple + plateau;
  }
  if (r < 117570) {
    if (r < 99000) return 1.26 + 0.41 * ripple;
    if (r < 104000) return 2.1 + 1.05 * ripple;
    if (r < 110000) return 3.6 + 1.1 * ripple;
    return 3.05 - (r - 110000) / 6800 + 0.66 * ripple;
  }
  if (r < 122050) {
    if (r < 117930) return r >= 117806 && r < 117824 ? 1.3 : 0;
    return 0.04 + 0.07 * ((r - 117930) / 4120) ** 3 + 0.032 * ripple;
  }
  if (r < 136770) {
    if ((r >= 133423 && r < 133745) || (r >= 136487 && r < 136522)) return 0;
    return 0.85 - 0.35 * (r - 122050) / 14720 + 0.097 * ripple;
  }
  if (r < 139826 || r > 140612) return 0;
  return 0.026 + 0.17 * Math.exp(-(((r - 140224) / 109) ** 2));
}
