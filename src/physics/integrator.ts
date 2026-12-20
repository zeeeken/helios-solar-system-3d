import {
  AU_IN_KM,
  AU_PER_DAY2_TO_MS2,
  AU_PER_DAY_TO_KMS,
  C_AU_PER_DAY_SQ,
  DEG2RAD,
  ENERGY_ASTRO_TO_JOULES,
  G_ASTRO,
  SOLAR_MASS_KG,
  TWO_PI,
  dateToJulianDate,
} from './constants';
import {
  CelestialBodySpec,
  SOLAR_SYSTEM_CATALOG,
  Vec3,
  getElementsForEpoch,
  keplerToCartesian,
} from './ephemeris';
import { rotationAtEpoch } from './rotation';

/**
 * 4th-Order Yoshida Symplectic Integrator Coefficients
 * Preserves symplectic phase-space volume & bounds energy drift over millennia.
 */
const CBRT2 = Math.cbrt(2);
const W1 = 1 / (2 - CBRT2);
const W0 = -CBRT2 / (2 - CBRT2);
const YOSHIDA_C = [W1 / 2, (W0 + W1) / 2, (W0 + W1) / 2, W1 / 2] as const;
const YOSHIDA_D = [W1, W0, W1] as const;
const SOFTENING_SQ = 1e-10; // (10^-5 AU)^2, about 1,496 km of softening

function updateMoonAcceleration(moon: SimulationBody, mu: number): void {
  const r = moon.relPos;
  const r2 = r.x * r.x + r.y * r.y + r.z * r.z;
  const a = -mu / Math.max(1e-24, r2 * Math.sqrt(r2));
  moon.acc.x = a * r.x;
  moon.acc.y = a * r.y;
  moon.acc.z = a * r.z;
}

export interface BodyTelemetry {
  distanceAU: number;
  distanceMkm: number;
  speedKms: number;
  accelMs2: number;
  semiMajorAxisAU: number;
  eccentricity: number;
  orbitalPeriodDays: number;
  specificEnergy: number;
  isEscaping: boolean;
}

export interface SimulationBody {
  spec: CelestialBodySpec;
  massSolar: number;
  /** Heliocentric / barycentric Cartesian position in AU (Three.js Y-up) */
  pos: Vec3;
  /** Velocity in AU / day */
  vel: Vec3;
  /** Instantaneous gravitational acceleration in AU / day^2 */
  acc: Vec3;
  /** Local relative position to parent (used for moons) in AU */
  relPos: Vec3;
  /** Local relative velocity to parent (used for moons) in AU/day */
  relVel: Vec3;
  /** Current axial rotation phase in radians */
  rotationAngle: number;
  /** Trail history (in AU, heliocentric or parent-relative for moons) */
  trail: Vec3[];
  trailAccumulator: number;
  /** Live physical telemetry */
  telemetry: BodyTelemetry;
}

export const MAX_KEPLER_SWEEP_POINTS = 64;

export interface KeplerSweepWedge {
  points: Vec3[];
  areaAU2: number;
  ageDays: number;
}

export interface SystemDiagnostics {
  julianDate: number;
  kineticEnergyJ: number;
  potentialEnergyJ: number;
  totalEnergyJ: number;
  initialEnergyJ: number;
  relativeEnergyDrift: number;
  angularMomentumNorm: number;
  barycenterAU: Vec3;
  barycenterOffsetSolarRadii: number;
  lastSubsteps: number;
}

export interface LaunchBodyConfig {
  preset: 'asteroid' | 'comet' | 'rogue_planet';
  distanceAU: number;
  angleDeg: number;
  inclinationDeg: number;
  speedFactor: number; // 1.0 = circular velocity, <1 elliptical inward, >1.414 hyperbolic escape
  massEarth: number;
}

export class SolarSystemPhysics {
  public bodies: SimulationBody[] = [];
  public bodyMap: Map<string, SimulationBody> = new Map();
  public julianDate: number;

  // Physics controls
  public solarMassMultiplier = 1.0;
  public enableMutualGravity = true;
  public enableGeneralRelativity = true;
  public customBodyCounter = 0;

  // Conservation tracking
  private initialEnergyAstro = 0;
  private energyInitialized = false;
  private lastSubsteps = 1;

  // Kepler 2nd Law equal-area sweep samples for focused body (visual points capped at MAX_KEPLER_SWEEP_POINTS)
  public sweepBodyId: string | null = null;
  public sweepWedges: KeplerSweepWedge[] = [];
  public activeSweepWedge: KeplerSweepWedge | null = null;
  private lastSweepRelPos: Vec3 | null = null;
  private sweepVisualAccumDays = 0;
  private sweepIntervalDays = 14;

  constructor(initialJD?: number) {
    this.julianDate = initialJD ?? dateToJulianDate(new Date());
    this.reset(this.julianDate);
  }

  public reset(jd?: number): void {
    this.julianDate = jd ?? dateToJulianDate(new Date());
    this.solarMassMultiplier = 1.0;
    this.bodies = [];
    this.bodyMap.clear();
    this.customBodyCounter = 0;
    this.lastSubsteps = 0;
    this.sweepWedges = [];
    this.activeSweepWedge = null;
    this.lastSweepRelPos = null;
    this.sweepVisualAccumDays = 0;

    // 1. Create heliocentric bodies first (Sun, planets, dwarf, comet)
    for (const spec of SOLAR_SYSTEM_CATALOG) {
      if (spec.category === 'moon') continue;
      let pos: Vec3 = { x: 0, y: 0, z: 0 };
      let vel: Vec3 = { x: 0, y: 0, z: 0 };
      const elements = getElementsForEpoch(spec, this.julianDate);
      if (elements) {
        const mu = G_ASTRO * (1.0 + spec.massSolar);
        const state = keplerToCartesian(elements, this.julianDate, mu);
        pos = state.pos;
        vel = state.vel;
      }

      const body: SimulationBody = {
        spec,
        massSolar: spec.massSolar,
        pos,
        vel,
        acc: { x: 0, y: 0, z: 0 },
        relPos: { x: 0, y: 0, z: 0 },
        relVel: { x: 0, y: 0, z: 0 },
        rotationAngle: rotationAtEpoch(spec.id, this.julianDate) ?? 0,
        trail: [{ ...pos }],
        trailAccumulator: 0,
        telemetry: this.emptyTelemetry(),
      };
      this.bodies.push(body);
      this.bodyMap.set(spec.id, body);
    }

    // 2. Apply Barycentric Momentum & COM Correction so the Solar System Barycenter sits at (0,0,0)
    //    This makes the Sun genuinely wobble around the SSB due to Jupiter & Saturn!
    this.recenterBarycenter();

    // 3. Create natural satellites (moons) relative to their parent planet
    for (const spec of SOLAR_SYSTEM_CATALOG) {
      if (spec.category !== 'moon' || !spec.parentId || !spec.elements) continue;
      const parent = this.bodyMap.get(spec.parentId);
      if (!parent) continue;

      const muLocal = G_ASTRO * (parent.massSolar + spec.massSolar);
      const localState = keplerToCartesian(spec.elements, this.julianDate, muLocal);

      const body: SimulationBody = {
        spec,
        massSolar: spec.massSolar,
        pos: {
          x: parent.pos.x + localState.pos.x,
          y: parent.pos.y + localState.pos.y,
          z: parent.pos.z + localState.pos.z,
        },
        vel: {
          x: parent.vel.x + localState.vel.x,
          y: parent.vel.y + localState.vel.y,
          z: parent.vel.z + localState.vel.z,
        },
        acc: { x: 0, y: 0, z: 0 },
        relPos: localState.pos,
        relVel: localState.vel,
        rotationAngle: 0,
        trail: [{ ...localState.pos }],
        trailAccumulator: 0,
        telemetry: this.emptyTelemetry(),
      };
      updateMoonAcceleration(body, muLocal);
      this.bodies.push(body);
      this.bodyMap.set(spec.id, body);
    }

    // Compute initial accelerations, energy baseline, and telemetry
    const primary = this.getHeliocentricBodies();
    this.computeAccelerations(primary);
    this.energyInitialized = false;
    this.computeDiagnostics();
    this.updateAllTelemetry();

    // Re-seed Kepler sweep cleanly if a sweep body was active before epoch reset
    if (this.sweepBodyId) {
      const prevId = this.sweepBodyId;
      this.sweepBodyId = null;
      this.setSweepBody(prevId);
    }
  }

  private emptyTelemetry(): BodyTelemetry {
    return {
      distanceAU: 0,
      distanceMkm: 0,
      speedKms: 0,
      accelMs2: 0,
      semiMajorAxisAU: 0,
      eccentricity: 0,
      orbitalPeriodDays: 0,
      specificEnergy: 0,
      isEscaping: false,
    };
  }

  public setSolarMassMultiplier(multiplier: number): void {
    this.solarMassMultiplier = Math.max(0.15, Math.min(3.0, multiplier));
    const sun = this.bodyMap.get('sun');
    if (sun) {
      sun.massSolar = this.solarMassMultiplier;
    }
    this.recomputeForces();
  }

  public setForces(mutual: boolean, relativity: boolean): void {
    this.enableMutualGravity = mutual;
    this.enableGeneralRelativity = relativity;
    this.recomputeForces();
  }

  // A paused simulation must still show the effect of editing the experiment.
  private recomputeForces(): void {
    this.computeAccelerations(this.getHeliocentricBodies());
    this.energyInitialized = false;
    this.updateAllTelemetry();
    this.computeDiagnostics();
  }

  public getHeliocentricBodies(): SimulationBody[] {
    return this.bodies.filter((b) => b.spec.category !== 'moon');
  }

  public getMoonBodies(): SimulationBody[] {
    return this.bodies.filter((b) => b.spec.category === 'moon');
  }

  private recenterBarycenter(): void {
    const primary = this.getHeliocentricBodies();
    let totalMass = 0;
    let cx = 0, cy = 0, cz = 0;
    let vx = 0, vy = 0, vz = 0;

    for (const b of primary) {
      totalMass += b.massSolar;
      cx += b.massSolar * b.pos.x;
      cy += b.massSolar * b.pos.y;
      cz += b.massSolar * b.pos.z;
      vx += b.massSolar * b.vel.x;
      vy += b.massSolar * b.vel.y;
      vz += b.massSolar * b.vel.z;
    }

    if (totalMass <= 0) return;
    cx /= totalMass; cy /= totalMass; cz /= totalMass;
    vx /= totalMass; vy /= totalMass; vz /= totalMass;

    for (const b of primary) {
      b.pos.x -= cx; b.pos.y -= cy; b.pos.z -= cz;
      b.vel.x -= vx; b.vel.y -= vy; b.vel.z -= vz;
      // Keep the initial sample heliocentric for orbit and trail alignment.
      if (b.spec.id === 'sun') b.trail = [{ ...b.pos }];
    }
  }

  /**
   * Launch a custom celestial body (asteroid, comet, or rogue planet) into the live N-body system.
   */
  public launchCustomBody(cfg: LaunchBodyConfig): SimulationBody {
    this.customBodyCounter += 1;
    const sun = this.bodyMap.get('sun')!;
    const angleRad = cfg.angleDeg * DEG2RAD;
    const incRad = cfg.inclinationDeg * DEG2RAD;

    const r = Math.max(0.3, cfg.distanceAU);
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);

    // Position in ecliptic plane
    const pos: Vec3 = {
      x: sun.pos.x + r * cosA,
      y: sun.pos.y,
      z: sun.pos.z - r * sinA,
    };

    // Circular velocity magnitude v_c = sqrt(G * M_sun / r)
    const mu = G_ASTRO * sun.massSolar;
    const vMag = Math.sqrt(mu / r) * cfg.speedFactor;

    // Prograde tangential unit vector tilted by inclination
    const tx = -sinA * Math.cos(incRad);
    const ty = Math.sin(incRad);
    const tz = -cosA * Math.cos(incRad);

    const vel: Vec3 = {
      x: sun.vel.x + tx * vMag,
      y: sun.vel.y + ty * vMag,
      z: sun.vel.z + tz * vMag,
    };

    const presetMeta = {
      asteroid: {
        labelZh: `自定义小行星 #${this.customBodyCounter}`,
        labelEn: `Asteroid-${this.customBodyCounter}`,
        radiusKm: 450,
        color: '#b8a898',
        orbitColor: '#d4b483',
        desc: '通过物理实验台注入 N 体引力场的小行星，受太阳与所有大行星实时引力摄动。',
      },
      comet: {
        labelZh: `自定义彗星 #${this.customBodyCounter}`,
        labelEn: `Comet-C/${this.customBodyCounter}`,
        radiusKm: 18,
        color: '#80f5ff',
        orbitColor: '#66e6ff',
        desc: '实验彗星沿计算轨道运动。离子尾指向背日方向，尘埃尾随彗星的运动弯曲。',
      },
      rogue_planet: {
        labelZh: `流浪巨行星 #${this.customBodyCounter}`,
        labelEn: `Rogue-${this.customBodyCounter}`,
        radiusKm: 52000,
        color: '#e07a5f',
        orbitColor: '#f28482',
        desc: '闯入太阳系的大质量流浪气态巨行星，会对内太阳系轨道产生显著的 N 体引力摄动！',
      },
    }[cfg.preset];

    const massKg = cfg.massEarth * 5.97219e24;
    const massSolar = massKg / SOLAR_MASS_KG;

    const spec: CelestialBodySpec = {
      id: `custom_${this.customBodyCounter}`,
      name: presetMeta.labelEn,
      nameZh: presetMeta.labelZh,
      symbol: cfg.preset === 'comet' ? '☄' : cfg.preset === 'rogue_planet' ? '◉' : '✦',
      category: cfg.preset === 'comet' ? 'comet' : 'custom',
      parentId: 'sun',
      massKg,
      massSolar,
      radiusKm: presetMeta.radiusKm,
      obliquityDeg: 15,
      rotationPeriodHours: 14,
      albedo: 0.25,
      meanTempK: 180,
      surfaceGravityMs2: cfg.preset === 'rogue_planet' ? 18.5 : 0.3,
      escapeVelocityKms: cfg.preset === 'rogue_planet' ? 42.0 : 0.6,
      orbitalPeriodDays: 0,
      colorHex: presetMeta.color,
      orbitColorHex: presetMeta.orbitColor,
      compositionZh: cfg.preset === 'rogue_planet' ? '氢氦巨行星 (实验天体)' : '硅酸盐与水冰 (实验天体)',
      summaryZh: presetMeta.desc,
    };

    const body: SimulationBody = {
      spec,
      massSolar,
      pos,
      vel,
      acc: { x: 0, y: 0, z: 0 },
      relPos: { x: 0, y: 0, z: 0 },
      relVel: { x: 0, y: 0, z: 0 },
      rotationAngle: 0,
      trail: [{ x: pos.x - sun.pos.x, y: pos.y - sun.pos.y, z: pos.z - sun.pos.z }],
      trailAccumulator: 0,
      telemetry: this.emptyTelemetry(),
    };

    this.bodies.push(body);
    this.bodyMap.set(spec.id, body);
    this.recomputeForces();
    return body;
  }

  public clearCustomBodies(): void {
    this.bodies = this.bodies.filter((b) => !b.spec.id.startsWith('custom_'));
    for (const key of Array.from(this.bodyMap.keys())) {
      if (key.startsWith('custom_')) this.bodyMap.delete(key);
    }
    if (this.sweepBodyId?.startsWith('custom_')) this.setSweepBody(null);
    this.recomputeForces();
  }

  /**
   * Compute Newtonian mutual N-body accelerations + optional 1PN General Relativity correction.
   */
  private computeAccelerations(bodies: SimulationBody[]): void {
    const n = bodies.length;
    for (let i = 0; i < n; i++) {
      bodies[i].acc.x = 0;
      bodies[i].acc.y = 0;
      bodies[i].acc.z = 0;
    }

    const sun = bodies[0]; // Sun is always index 0
    const softSq = SOFTENING_SQ;

    if (this.enableMutualGravity) {
      // Full O(N^2) pairwise Newtonian gravity (Newton's 3rd law symmetric)
      for (let i = 0; i < n; i++) {
        const bi = bodies[i];
        const pix = bi.pos.x, piy = bi.pos.y, piz = bi.pos.z;
        for (let j = i + 1; j < n; j++) {
          const bj = bodies[j];
          const dx = bj.pos.x - pix;
          const dy = bj.pos.y - piy;
          const dz = bj.pos.z - piz;
          const r2 = dx * dx + dy * dy + dz * dz + softSq;
          const invR = 1 / Math.sqrt(r2);
          const invR3 = invR * invR * invR;
          const gInvR3 = G_ASTRO * invR3;

          const fi = gInvR3 * bj.massSolar;
          const fj = gInvR3 * bi.massSolar;

          bi.acc.x += dx * fi;
          bi.acc.y += dy * fi;
          bi.acc.z += dz * fi;

          bj.acc.x -= dx * fj;
          bj.acc.y -= dy * fj;
          bj.acc.z -= dz * fj;
        }
      }
    } else {
      // Restricted central-body gravity (Sun -> planets only)
      const muSun = G_ASTRO * sun.massSolar;
      for (let i = 1; i < n; i++) {
        const bi = bodies[i];
        const dx = sun.pos.x - bi.pos.x;
        const dy = sun.pos.y - bi.pos.y;
        const dz = sun.pos.z - bi.pos.z;
        const r2 = dx * dx + dy * dy + dz * dz + softSq;
        const invR3 = 1 / (r2 * Math.sqrt(r2));
        const f = muSun * invR3;
        bi.acc.x = dx * f;
        bi.acc.y = dy * f;
        bi.acc.z = dz * f;
      }
    }

    // 1PN Post-Newtonian General Relativity correction around the Sun (Schwarzschild geodesic)
    // Approximate solar term only. The diagnostics track Newtonian energy.
    if (this.enableGeneralRelativity && sun) {
      const muSun = G_ASTRO * sun.massSolar;
      const coeffBase = muSun / C_AU_PER_DAY_SQ;
      for (let i = 1; i < n; i++) {
        const b = bodies[i];
        const rx = b.pos.x - sun.pos.x;
        const ry = b.pos.y - sun.pos.y;
        const rz = b.pos.z - sun.pos.z;
        const r2 = rx * rx + ry * ry + rz * rz + softSq;
        const r = Math.sqrt(r2);
        const r3 = r2 * r;

        const vx = b.vel.x - sun.vel.x;
        const vy = b.vel.y - sun.vel.y;
        const vz = b.vel.z - sun.vel.z;
        const v2 = vx * vx + vy * vy + vz * vz;
        const rDotV = rx * vx + ry * vy + rz * vz;

        const factor = coeffBase / r3;
        const radialTerm = (4 * muSun) / r - v2;
        const velTerm = 4 * rDotV;

        b.acc.x += factor * (radialTerm * rx + velTerm * vx);
        b.acc.y += factor * (radialTerm * ry + velTerm * vy);
        b.acc.z += factor * (radialTerm * rz + velTerm * vz);
      }
    }
  }

  /**
   * Advance the simulation by deltaDays (can be positive or negative — Yoshida is time-reversible!).
   */
  public step(deltaDays: number): void {
    if (Math.abs(deltaDays) < 1e-12) return;

    const primary = this.getHeliocentricBodies();

    // Adaptive substep count so fast inner orbits (Mercury 88d) & eccentric comets remain accurate
    // even during low-FPS foreground frames at high warp speeds
    const maxStepDays = 0.25;
    const substeps = Math.max(1, Math.min(1500, Math.ceil(Math.abs(deltaDays) / maxStepDays)));
    const h = deltaDays / substeps;
    this.lastSubsteps = substeps;

    // 4th-order Yoshida symplectic integration for heliocentric N-body system
    for (let s = 0; s < substeps; s++) {
      // Drift 1
      for (let i = 0; i < primary.length; i++) {
        const b = primary[i];
        b.pos.x += YOSHIDA_C[0] * h * b.vel.x;
        b.pos.y += YOSHIDA_C[0] * h * b.vel.y;
        b.pos.z += YOSHIDA_C[0] * h * b.vel.z;
      }
      // Kick 1
      this.computeAccelerations(primary);
      for (let i = 0; i < primary.length; i++) {
        const b = primary[i];
        b.vel.x += YOSHIDA_D[0] * h * b.acc.x;
        b.vel.y += YOSHIDA_D[0] * h * b.acc.y;
        b.vel.z += YOSHIDA_D[0] * h * b.acc.z;
      }
      // Drift 2
      for (let i = 0; i < primary.length; i++) {
        const b = primary[i];
        b.pos.x += YOSHIDA_C[1] * h * b.vel.x;
        b.pos.y += YOSHIDA_C[1] * h * b.vel.y;
        b.pos.z += YOSHIDA_C[1] * h * b.vel.z;
      }
      // Kick 2
      this.computeAccelerations(primary);
      for (let i = 0; i < primary.length; i++) {
        const b = primary[i];
        b.vel.x += YOSHIDA_D[1] * h * b.acc.x;
        b.vel.y += YOSHIDA_D[1] * h * b.acc.y;
        b.vel.z += YOSHIDA_D[1] * h * b.acc.z;
      }
      // Drift 3
      for (let i = 0; i < primary.length; i++) {
        const b = primary[i];
        b.pos.x += YOSHIDA_C[2] * h * b.vel.x;
        b.pos.y += YOSHIDA_C[2] * h * b.vel.y;
        b.pos.z += YOSHIDA_C[2] * h * b.vel.z;
      }
      // Kick 3
      this.computeAccelerations(primary);
      for (let i = 0; i < primary.length; i++) {
        const b = primary[i];
        b.vel.x += YOSHIDA_D[2] * h * b.acc.x;
        b.vel.y += YOSHIDA_D[2] * h * b.acc.y;
        b.vel.z += YOSHIDA_D[2] * h * b.acc.z;
      }
      // Drift 4
      for (let i = 0; i < primary.length; i++) {
        const b = primary[i];
        b.pos.x += YOSHIDA_C[3] * h * b.vel.x;
        b.pos.y += YOSHIDA_C[3] * h * b.vel.y;
        b.pos.z += YOSHIDA_C[3] * h * b.vel.z;
      }

      // Accumulate Kepler 2nd Law area per substep for frame-rate-independent accuracy
      if (this.sweepBodyId) {
        this.updateKeplerSweep(h);
      }
    }

    // Refresh accelerations for vector visualization & telemetry
    this.computeAccelerations(primary);
    this.julianDate += deltaDays;

    // Advance moons via exact local Keplerian ephemeris around their live N-body parent planet
    // (guarantees unconditional stability for fast moons like Io at 1.77d even at 365 days/sec!)
    const moons = this.getMoonBodies();
    for (const moon of moons) {
      const parent = moon.spec.parentId ? this.bodyMap.get(moon.spec.parentId) : null;
      if (!parent || !moon.spec.elements) continue;

      const muLocal = G_ASTRO * (parent.massSolar + moon.massSolar);
      const local = keplerToCartesian(moon.spec.elements, this.julianDate, muLocal);
      moon.relPos = local.pos;
      moon.relVel = local.vel;
      moon.pos.x = parent.pos.x + local.pos.x;
      moon.pos.y = parent.pos.y + local.pos.y;
      moon.pos.z = parent.pos.z + local.pos.z;
      moon.vel.x = parent.vel.x + local.vel.x;
      moon.vel.y = parent.vel.y + local.vel.y;
      moon.vel.z = parent.vel.z + local.vel.z;

      updateMoonAcceleration(moon, muLocal);
    }

    // Update axial rotations & trajectory trail history
    const dtHours = deltaDays * 24;
    for (const b of this.bodies) {
      if (b.spec.rotationPeriodHours !== 0) {
        b.rotationAngle = rotationAtEpoch(b.spec.id, this.julianDate) ??
          (b.rotationAngle + (dtHours / b.spec.rotationPeriodHours) * TWO_PI) % TWO_PI;
      }

      // Record N-body trails with adaptive spacing
      b.trailAccumulator += Math.abs(deltaDays);
      const sampleInterval =
        b.spec.category === 'moon'
          ? Math.max(0.05, b.spec.orbitalPeriodDays / 90)
          : b.spec.id === 'sun'
            ? 15
            : Math.max(0.4, Math.min(25, (b.spec.orbitalPeriodDays || 365) / 220));

      if (b.trailAccumulator >= sampleInterval) {
        b.trailAccumulator = 0;
        const sun = this.bodyMap.get('sun')!;
        const point = b.spec.category === 'moon' ? { ...b.relPos } : b === sun ? { ...b.pos } :
          { x: b.pos.x - sun.pos.x, y: b.pos.y - sun.pos.y, z: b.pos.z - sun.pos.z };
        b.trail.push(point);
        const maxLen = b.spec.category === 'comet' || b.spec.category === 'custom' ? 600 : 320;
        if (b.trail.length > maxLen) {
          b.trail.shift();
        }
      }
    }

    this.updateAllTelemetry();
  }

  public setSweepBody(bodyId: string | null): void {
    if (this.sweepBodyId === bodyId) return;
    this.sweepBodyId = bodyId;
    this.sweepWedges = [];
    this.activeSweepWedge = null;
    this.lastSweepRelPos = null;
    this.sweepVisualAccumDays = 0;

    if (bodyId) {
      const b = this.bodyMap.get(bodyId);
      const sun = this.bodyMap.get('sun');
      if (b && sun && b.spec.id !== 'sun' && b.spec.category !== 'moon') {
        const period = b.spec.orbitalPeriodDays || 365;
        // 1/12th of orbital period makes equal-area wedges vividly clear
        this.sweepIntervalDays = Math.max(4, Math.min(180, period / 12));
        // Always use heliocentric coordinates (body - sun) for start and all subsequent points
        const relStart: Vec3 = {
          x: b.pos.x - sun.pos.x,
          y: b.pos.y - sun.pos.y,
          z: b.pos.z - sun.pos.z,
        };
        this.lastSweepRelPos = { ...relStart };
        this.activeSweepWedge = {
          points: [{ ...relStart }],
          areaAU2: 0,
          ageDays: 0,
        };
      }
    }
  }

  private updateKeplerSweep(substepDays: number): void {
    if (!this.sweepBodyId || !this.activeSweepWedge) return;
    const body = this.bodyMap.get(this.sweepBodyId);
    const sun = this.bodyMap.get('sun');
    if (!body || !sun || body.spec.id === 'sun' || body.spec.category === 'moon') return;

    const dtAbs = Math.abs(substepDays);
    if (dtAbs <= 0) return;

    const relCur: Vec3 = {
      x: body.pos.x - sun.pos.x,
      y: body.pos.y - sun.pos.y,
      z: body.pos.z - sun.pos.z,
    };

    const prev = this.lastSweepRelPos;
    let stepArea = 0;
    if (prev) {
      // Exact heliocentric triangle area = 0.5 * |r_prev x r_cur| (decoupled from visual point cap)
      const cx = prev.y * relCur.z - prev.z * relCur.y;
      const cy = prev.z * relCur.x - prev.x * relCur.z;
      const cz = prev.x * relCur.y - prev.y * relCur.x;
      stepArea = 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
    }

    const wedge = this.activeSweepWedge;
    const remainingDays = this.sweepIntervalDays - wedge.ageDays;

    if (prev && dtAbs >= remainingDays && remainingDays > 0) {
      // Split substep linearly at the exact wedge boundary so area & seam are frame-rate independent
      const frac = Math.max(0, Math.min(1, remainingDays / dtAbs));
      const boundary: Vec3 = {
        x: prev.x + (relCur.x - prev.x) * frac,
        y: prev.y + (relCur.y - prev.y) * frac,
        z: prev.z + (relCur.z - prev.z) * frac,
      };
      const firstArea = stepArea * frac;
      const secondArea = stepArea - firstArea;
      const overflowDays = dtAbs - remainingDays;

      wedge.areaAU2 += firstArea;
      wedge.ageDays += remainingDays;
      this.appendSweepVisualPoint(wedge, boundary, true);

      this.sweepWedges.push({
        points: wedge.points.map((p) => ({ ...p })),
        areaAU2: wedge.areaAU2,
        ageDays: wedge.ageDays,
      });
      if (this.sweepWedges.length > 6) {
        this.sweepWedges.shift();
      }

      // Start next wedge cleanly from the exact same boundary point for zero-gap continuity
      const nextWedge: KeplerSweepWedge = {
        points: [{ ...boundary }],
        areaAU2: secondArea,
        ageDays: overflowDays,
      };
      this.activeSweepWedge = nextWedge;
      this.sweepVisualAccumDays = overflowDays;
      if (overflowDays > 0) {
        this.appendSweepVisualPoint(nextWedge, relCur, false);
      }
      this.lastSweepRelPos = { ...relCur };
      return;
    }

    wedge.areaAU2 += stepArea;
    wedge.ageDays += dtAbs;
    this.sweepVisualAccumDays += dtAbs;
    this.appendSweepVisualPoint(wedge, relCur, false);
    this.lastSweepRelPos = { ...relCur };
  }

  private appendSweepVisualPoint(wedge: KeplerSweepWedge, relCur: Vec3, forceBoundary: boolean): void {
    const pts = wedge.points;
    const sampleStepDays = this.sweepIntervalDays / (MAX_KEPLER_SWEEP_POINTS - 2);

    if (pts.length === 1) {
      pts.push({ ...relCur });
      return;
    }

    if (forceBoundary) {
      if (pts.length < MAX_KEPLER_SWEEP_POINTS) {
        pts.push({ ...relCur });
      } else {
        pts[pts.length - 1] = { ...relCur };
      }
      return;
    }

    // Reserve the final slot for the live/closing boundary point so total count never exceeds MAX_KEPLER_SWEEP_POINTS
    if (this.sweepVisualAccumDays >= sampleStepDays && pts.length < MAX_KEPLER_SWEEP_POINTS - 1) {
      this.sweepVisualAccumDays = 0;
      pts.push({ ...relCur });
    } else {
      pts[pts.length - 1] = { ...relCur };
    }
  }

  private updateAllTelemetry(): void {
    const sun = this.bodyMap.get('sun');
    if (!sun) return;
    const bary = this.getBarycenterAU();
    let px = 0, py = 0, pz = 0, mass = 0;
    for (const b of this.bodies) {
      if (b.spec.category === 'moon') continue;
      mass += b.massSolar;
      px += b.massSolar * b.vel.x;
      py += b.massSolar * b.vel.y;
      pz += b.massSolar * b.vel.z;
    }

    for (const b of this.bodies) {
      if (b.spec.id === 'sun') {
        const r = Math.hypot(b.pos.x - bary.x, b.pos.y - bary.y, b.pos.z - bary.z);
        const v = Math.hypot(b.vel.x - px / mass, b.vel.y - py / mass, b.vel.z - pz / mass);
        const a = Math.hypot(b.acc.x, b.acc.y, b.acc.z);
        b.telemetry = {
          distanceAU: r,
          distanceMkm: (r * AU_IN_KM) / 1e6,
          speedKms: v * AU_PER_DAY_TO_KMS,
          accelMs2: a * AU_PER_DAY2_TO_MS2,
          semiMajorAxisAU: 0,
          eccentricity: 0,
          orbitalPeriodDays: 0,
          specificEnergy: 0,
          isEscaping: false,
        };
        continue;
      }

      const ref =
        b.spec.category === 'moon' && b.spec.parentId
          ? this.bodyMap.get(b.spec.parentId) ?? sun
          : sun;

      const rx = b.pos.x - ref.pos.x;
      const ry = b.pos.y - ref.pos.y;
      const rz = b.pos.z - ref.pos.z;
      const vx = b.vel.x - ref.vel.x;
      const vy = b.vel.y - ref.vel.y;
      const vz = b.vel.z - ref.vel.z;

      const r = Math.hypot(rx, ry, rz);
      const v2 = vx * vx + vy * vy + vz * vz;
      const v = Math.sqrt(v2);
      const accMag = Math.hypot(b.acc.x, b.acc.y, b.acc.z);

      // Osculating Keplerian elements via Vis-Viva & Laplace-Runge-Lenz eccentricity vector
      const mu = G_ASTRO * (ref.massSolar + b.massSolar);
      const eps = 0.5 * v2 - mu / Math.max(r, 1e-12); // Specific orbital energy
      const isEscaping = eps >= 0;
      const a = isEscaping ? Infinity : -mu / (2 * eps);

      // h = r x v
      const hx = ry * vz - rz * vy;
      const hy = rz * vx - rx * vz;
      const hz = rx * vy - ry * vx;
      // e_vec = (v x h) / mu - r / |r|
      const vxhx = vy * hz - vz * hy;
      const vxhy = vz * hx - vx * hz;
      const vxhz = vx * hy - vy * hx;
      const ex = vxhx / mu - rx / Math.max(r, 1e-12);
      const ey = vxhy / mu - ry / Math.max(r, 1e-12);
      const ez = vxhz / mu - rz / Math.max(r, 1e-12);
      const e = Math.hypot(ex, ey, ez);

      const periodDays =
        !isEscaping && Number.isFinite(a) && a > 0
          ? TWO_PI * Math.sqrt((a * a * a) / mu)
          : Infinity;

      b.telemetry = {
        distanceAU: r,
        distanceMkm: (r * AU_IN_KM) / 1e6,
        speedKms: v * AU_PER_DAY_TO_KMS,
        accelMs2: accMag * AU_PER_DAY2_TO_MS2,
        semiMajorAxisAU: a,
        eccentricity: e,
        orbitalPeriodDays: periodDays,
        specificEnergy: eps,
        isEscaping,
      };
    }
  }

  /**
   * Compute live Solar System Barycenter (center of mass of all heliocentric bodies) in AU.
   */
  public getBarycenterAU(): Vec3 {
    const primary = this.getHeliocentricBodies();
    let totalMass = 0;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < primary.length; i++) {
      const bi = primary[i];
      totalMass += bi.massSolar;
      cx += bi.massSolar * bi.pos.x;
      cy += bi.massSolar * bi.pos.y;
      cz += bi.massSolar * bi.pos.z;
    }
    return totalMass > 0 ? { x: cx / totalMass, y: cy / totalMass, z: cz / totalMass } : { x: 0, y: 0, z: 0 };
  }

  public computeDiagnostics(): SystemDiagnostics {
    const primary = this.getHeliocentricBodies();
    // In the central-force experiment the Sun coasts at constant velocity.
    // Measure energy and angular momentum in its inertial frame.
    const origin = this.enableMutualGravity ? null : primary[0];
    let kinetic = 0;
    let potential = 0;
    let lx = 0, ly = 0, lz = 0;
    let totalMass = 0;
    let cx = 0, cy = 0, cz = 0;

    for (let i = 0; i < primary.length; i++) {
      const bi = primary[i];
      const vx = bi.vel.x - (origin?.vel.x ?? 0), vy = bi.vel.y - (origin?.vel.y ?? 0), vz = bi.vel.z - (origin?.vel.z ?? 0);
      const x = bi.pos.x - (origin?.pos.x ?? 0), y = bi.pos.y - (origin?.pos.y ?? 0), z = bi.pos.z - (origin?.pos.z ?? 0);
      const v2 = vx * vx + vy * vy + vz * vz;
      kinetic += 0.5 * bi.massSolar * v2;

      lx += bi.massSolar * (y * vz - z * vy);
      ly += bi.massSolar * (z * vx - x * vz);
      lz += bi.massSolar * (x * vy - y * vx);

      totalMass += bi.massSolar;
      cx += bi.massSolar * bi.pos.x;
      cy += bi.massSolar * bi.pos.y;
      cz += bi.massSolar * bi.pos.z;

      if (origin && i > 0) continue;
      for (let j = i + 1; j < primary.length; j++) {
        const bj = primary[j];
        const dx = bj.pos.x - bi.pos.x;
        const dy = bj.pos.y - bi.pos.y;
        const dz = bj.pos.z - bi.pos.z;
        const r = Math.sqrt(dx * dx + dy * dy + dz * dz + SOFTENING_SQ);
        potential -= (G_ASTRO * bi.massSolar * bj.massSolar) / r;
      }
    }

    const total = kinetic + potential;
    if (!this.energyInitialized) {
      this.initialEnergyAstro = total;
      this.energyInitialized = true;
    }

    const drift =
      Math.abs(this.initialEnergyAstro) > 1e-20
        ? Math.abs((total - this.initialEnergyAstro) / this.initialEnergyAstro)
        : 0;

    const bary =
      totalMass > 0
        ? { x: cx / totalMass, y: cy / totalMass, z: cz / totalMass }
        : { x: 0, y: 0, z: 0 };

    const sun = this.bodyMap.get('sun');
    const sunToBaryAU = sun
      ? Math.hypot(bary.x - sun.pos.x, bary.y - sun.pos.y, bary.z - sun.pos.z)
      : 0;
    const sunRadiusAU = 696_340 / AU_IN_KM;

    return {
      julianDate: this.julianDate,
      kineticEnergyJ: kinetic * ENERGY_ASTRO_TO_JOULES,
      potentialEnergyJ: potential * ENERGY_ASTRO_TO_JOULES,
      totalEnergyJ: total * ENERGY_ASTRO_TO_JOULES,
      initialEnergyJ: this.initialEnergyAstro * ENERGY_ASTRO_TO_JOULES,
      relativeEnergyDrift: drift,
      angularMomentumNorm: Math.hypot(lx, ly, lz),
      barycenterAU: bary,
      barycenterOffsetSolarRadii: sunToBaryAU / sunRadiusAU,
      lastSubsteps: this.lastSubsteps,
    };
  }
}
