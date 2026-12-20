import { AU_PER_DAY_TO_KMS, AU_PER_DAY2_TO_MS2, DEG2RAD, G_ASTRO, TWO_PI } from './constants';
import { SolarSystemPhysics, type LaunchBodyConfig } from './integrator';
import type { Vec3 } from './ephemeris';

/** Ideal two-body readings, independent of the exaggerated display height. */
export function solarOrbitAt(radiusAU: number, mass: number) {
  const mu = G_ASTRO * mass;
  const speed = Math.sqrt(mu / radiusAU);
  return {
    acceleration: mu / (radiusAU * radiusAU) * AU_PER_DAY2_TO_MS2,
    circular: speed * AU_PER_DAY_TO_KMS,
    escape: Math.SQRT2 * speed * AU_PER_DAY_TO_KMS,
    period: TWO_PI * radiusAU / speed,
  };
}

/** Same tangential launch convention as the integrator, without other planets. */
export function predictLaunch(cfg: LaunchBodyConfig, solarMass: number) {
  const r = cfg.distanceAU;
  const f2 = cfg.speedFactor ** 2;
  const a = r / (2 - f2);
  const e = f2 - 1; // signed so θ=0 is always the injection point
  const bound = f2 < 2;
  const limit = bound ? TWO_PI : Math.acos(-1 / e) * 0.955;
  const angle = cfg.angleDeg * DEG2RAD;
  const inc = cfg.inclinationDeg * DEG2RAD;
  const cosA = Math.cos(angle), sinA = Math.sin(angle);
  const points: Vec3[] = [];
  for (let i = 0; i <= 280; i++) {
    const t = i / 280 * limit;
    const radius = r * f2 / (1 + e * Math.cos(t));
    const x = radius * Math.cos(t), y = radius * Math.sin(t);
    points.push({
      x: cosA * x - sinA * Math.cos(inc) * y,
      y: Math.sin(inc) * y,
      z: -sinA * x - cosA * Math.cos(inc) * y,
    });
  }
  return {
    points, bound,
    perihelion: e >= 0 ? r : a * f2,
    halfPeriod: bound ? Math.PI * Math.sqrt(a ** 3 / (G_ASTRO * solarMass)) : Infinity,
    speed: solarOrbitAt(r, solarMass).circular * cfg.speedFactor,
  };
}

export function challengeConfig(speedFactor: number): LaunchBodyConfig {
  return { preset: 'comet', distanceAU: 2.4, angleDeg: 24, inclinationDeg: 0, speedFactor, massEarth: 1e-9 };
}

/** A separate solar system prevents trial launches from changing the user's experiment. */
export class CometTrial {
  private readonly system: SolarSystemPhysics;
  private readonly comet;
  private readonly sun;
  private readonly duration: number;
  private pending = 0;
  public days = 0;
  public distance = 2.4;
  public closest = Infinity;
  public done = false;
  public points: Vec3[] = [];

  constructor(jd: number, public readonly factor: number) {
    this.system = new SolarSystemPhysics(jd);
    const config = challengeConfig(factor);
    this.comet = this.system.launchCustomBody(config);
    this.sun = this.system.bodyMap.get('sun')!;
    this.duration = predictLaunch(config, 1).halfPeriod;
    this.sample();
  }

  private sample(): void {
    const a = this.comet.pos, b = this.sun.pos;
    this.points.push({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  }

  public advance(seconds: number): void {
    this.pending += seconds * this.duration / 7;
    // Fixed step makes the measured minimum independent of rendering frame rate.
    while (!this.done && this.pending >= 0.25) {
      this.pending -= 0.25;
      this.system.step(0.25);
      this.days += 0.25;
      this.distance = this.comet.telemetry.distanceAU;
      this.done = (this.days > this.duration / 2 && this.distance > this.closest + 1e-8)
        || this.days > this.duration * 1.5;
      this.closest = Math.min(this.closest, this.distance);
      if (this.done || this.days % 1 === 0) this.sample();
    }
  }
}
