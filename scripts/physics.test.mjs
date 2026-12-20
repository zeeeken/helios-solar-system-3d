import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { Vector3 } from 'three';

// Exercise the same TypeScript modules as the production app without a browser.
const vite = await createServer({
  configFile: false, appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const load = path => vite.ssrLoadModule('/src/' + path + '.ts');
const { SolarSystemPhysics, MAX_KEPLER_SWEEP_POINTS } = await load('physics/integrator');
const { SimulationClock } = await load('physics/clock');
const { challengeConfig, predictLaunch, CometTrial, solarOrbitAt } = await load('physics/experiment');
const { J2000_JD, HALLEY_2061_JD, HALLEY_2061_JUMP_LEAD_DAYS, julianDateToDate } = await load('physics/constants');
const { planFlight, flyPoint } = await load('rendering/flight');
const { getBodyVisualRadius, mapHeliocentricDistance, radialDistanceAU } = await load('rendering/scale');
const { rotationAtEpoch, equatorialFrame } = await load('physics/rotation');
const { Detail } = await load('rendering/Detail');
const { saturnDepth, uranusDepth, EQUATOR_KM, ringMotion } = await load('physics/rings');
const { createPlanetaryRingTexture } = await load('rendering/textures');
const relative = (a, b) => new Vector3().subVectors(a, b);
const near = (a, b, eps = 1e-10) => assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b);

test('ring bands, optical depth and particle orbits agree at the main ring boundaries', () => {
  const p = new SolarSystemPhysics(J2000_JD);
  const planet = p.bodyMap.get('saturn').spec;
  const rate = ringMotion(planet.massSolar, 100000, planet.rotationPeriodHours);
  assert.ok(rate < 0);
  near(ringMotion(planet.massSolar, 400000, planet.rotationPeriodHours) / rate, 1 / 8);
  near(ringMotion(planet.massSolar, 100000, -planet.rotationPeriodHours), -rate);
  assert.ok(saturnDepth(106000) > saturnDepth(125000));
  assert.ok(saturnDepth(120000) > 0 && saturnDepth(120000) < 0.2);
  assert.equal(saturnDepth(133520), 0);
  assert.equal(saturnDepth(136500), 0);
  assert.ok(uranusDepth(51149) > uranusDepth(50024));
  const { ringInnerRatio: inner, ringOuterRatio: outer } = planet;
  const map = createPlanetaryRingTexture('saturn', inner, outer);
  const { data, width } = map.image;
  const alpha = r => data[4 * Math.floor(width * (r / EQUATOR_KM.saturn - inner) / (outer - inner)) + 3];
  assert.ok(alpha(106000) > 225 && alpha(120000) < 48);
  assert.equal(alpha(133520), 0);
  assert.ok(alpha(135100) > 60);
  map.dispose();
});

test('automatic detail responds to sustained load and recovers without rapid oscillation', () => {
  const detail = new Detail();
  const sample = (frames, dt) => {
    let changes = 0;
    for (let i = 0; i < frames; ++i) if (detail.sample(dt)) changes++;
    return changes;
  };
  assert.equal(sample(200, 0), 0);
  assert.equal(sample(2, 1.25), 0);
  assert.equal(sample(80, 1 / 64), 0);
  assert.equal(sample(11, 1 / 8), 0);
  assert.equal(sample(1, 1 / 8), 1);
  assert.equal(detail.density, 0.46);
  assert.equal(sample(96 * 4, 1 / 64), 0);
  assert.equal(sample(48, 1 / 32), 0);
  assert.equal(sample(96 * 4, 1 / 64), 0);
  assert.equal(sample(96, 1 / 64), 1);
  assert.equal(detail.density, 0.73);
  assert.equal(sample(96 * 5, 1 / 64), 1);
  assert.equal(detail.density, 1);
});

test('detail presets and stills respect separate pixel budgets', () => {
  const detail = new Detail();
  detail.select('eco');
  assert.equal(detail.ratio(1280, 800, 1), 0.7);
  assert.equal(detail.ratio(390, 844, 3), 1);
  for (let i = 0; i < 960; ++i) assert.equal(detail.sample(1 / 64), false);
  assert.equal(detail.photoRatio(1280, 800, 0.7), 2);
  assert.equal(detail.density, 0.46);
  const large = detail.photoRatio(3840, 2160, 0.58);
  near(3840 * 2160 * large ** 2, 4_200_000, 1e-6);
  detail.select('high');
  for (let i = 0; i < 120; ++i) assert.equal(detail.sample(1 / 8), false);
  assert.equal(detail.ratio(3840, 2160, 1), 1);
  assert.equal(detail.photoRatio(3840, 2160, 1), 1);
  detail.select('auto');
  assert.equal(detail.density, 1);
});

test('the initial and reset states include moon accelerations and heliocentric trail samples', () => {
  const p = new SolarSystemPhysics(J2000_JD);
  for (const jd of [J2000_JD, HALLEY_2061_JD]) {
    p.reset(jd);
    assert.equal(p.bodies.length, 17);
    assert.ok(new Vector3().copy(p.getBarycenterAU()).length() < 1e-12);
    const sun = p.bodyMap.get('sun');
    for (const b of p.bodies) {
      const ref = b.spec.category === 'moon' ? p.bodyMap.get(b.spec.parentId) : sun;
      if (b !== sun) assert.ok(relative(b.pos, ref.pos).distanceTo(b.trail[0]) < 1e-12);
      assert.ok(b.telemetry.accelMs2 > 0);
    }
    const a = p.bodyMap.get('moon').telemetry.accelMs2;
    p.step(1e-5);
    near(p.bodyMap.get('moon').telemetry.accelMs2, a, 1e-7);
  }
});

test('forward and reverse Newtonian integration and energy diagnostics in both force modes', () => {
  for (const mutual of [true, false]) {
    const p = new SolarSystemPhysics(J2000_JD);
    p.setForces(mutual, false);
    const before = p.bodies.map(b => new Vector3().copy(b.pos));
    p.step(365.25);
    assert.ok(p.computeDiagnostics().relativeEnergyDrift < 1e-8);
    p.step(-365.25);
    near(p.julianDate, J2000_JD);
    p.bodies.forEach((b, i) => assert.ok(before[i].distanceTo(b.pos) < 1e-9, b.spec.id));
  }
});

test('changing solar mass or injecting and clearing objects refreshes paused telemetry', () => {
  const p = new SolarSystemPhysics(J2000_JD);
  p.setForces(false, false);
  const earth = p.bodyMap.get('earth');
  const accel = earth.telemetry.accelMs2;
  p.setSolarMassMultiplier(2);
  near(earth.telemetry.accelMs2, 2 * accel);
  const cfg = { ...challengeConfig(0.85), inclinationDeg: 22 };
  const prediction = predictLaunch(cfg, 2);
  const comet = p.launchCustomBody(cfg);
  near(comet.telemetry.distanceAU, cfg.distanceAU);
  near(comet.telemetry.speedKms, prediction.speed);
  assert.ok(relative(comet.pos, p.bodyMap.get('sun').pos).distanceTo(prediction.points[0]) < 1e-10);
  p.clearCustomBodies();
  assert.equal(p.bodyMap.size, 17);
  assert.equal(p.julianDate, J2000_JD);
  near(p.computeDiagnostics().relativeEnergyDrift, 0);
});

test('two-body forecast includes the launch point, elliptical return, and open escape branch', () => {
  const circular = predictLaunch(challengeConfig(1), 1);
  for (const v of circular.points) near(Math.hypot(v.x, v.y, v.z), 2.4);
  const ellipse = predictLaunch(challengeConfig(0.85), 1);
  assert.ok(ellipse.bound && ellipse.perihelion < 2.4);
  near(new Vector3().copy(ellipse.points[140]).length(), ellipse.perihelion);
  for (const f of [Math.SQRT2, 1.55]) {
    const escape = predictLaunch(challengeConfig(f), 1);
    assert.equal(escape.bound, false);
    assert.ok(escape.points.every(v => Object.values(v).every(Number.isFinite)));
  }
});

test('1 AU challenge yields the same final minimum at 60 FPS and 8 FPS', () => {
  const run = (fps, f) => {
    const trial = new CometTrial(J2000_JD, f);
    for (let i = 0; i < 12 * fps && !trial.done; i++) trial.advance(1 / fps);
    assert.ok(trial.done);
    return trial;
  };
  const a = run(60, 0.7670), b = run(8, 0.7670);
  assert.equal(a.closest, b.closest);
  assert.equal(a.days, b.days);
  near(a.closest, 1, 0.001);
  assert.ok(run(12, 0.85).closest > 1.02);
  assert.ok(run(12, 0.7).closest < 0.98);
});

test('equal-time Mercury sweeps stay bounded and share endpoints at different step sizes', () => {
  const p = new SolarSystemPhysics(J2000_JD);
  p.setForces(false, false);
  p.setSweepBody('mercury');
  for (let i = 0; i < 4000; i++) p.step(0.004);
  p.step(64);
  assert.equal(p.sweepWedges.length, 6);
  const all = [...p.sweepWedges, p.activeSweepWedge];
  all.forEach((wedge, i) => {
    assert.ok(wedge.points.length <= MAX_KEPLER_SWEEP_POINTS);
    if (i) assert.deepEqual(wedge.points[0], all[i - 1].points.at(-1));
    if (i < 6) near(wedge.areaAU2, all[0].areaAU2, 1e-5);
  });
});

test('Halley preset approaches the 2061 perihelion and all three scales preserve ordering', () => {
  const p = new SolarSystemPhysics(HALLEY_2061_JD - HALLEY_2061_JUMP_LEAD_DAYS);
  const halley = p.bodyMap.get('halley');
  const start = halley.telemetry.distanceAU;
  p.step(HALLEY_2061_JUMP_LEAD_DAYS);
  const r = halley.telemetry.distanceAU;
  assert.equal(julianDateToDate(p.julianDate).toISOString().slice(0, 10), '2061-07-28');
  assert.ok(r < start && r > 0.57 && r < 0.61);
  p.step(5);
  assert.ok(halley.telemetry.distanceAU > r);
  for (const mode of ['observatory', 'true_orbit', 'true_size']) {
    let last = -1;
    for (const au of [0, 0.3, 1, 5, 25, 60]) {
      const current = mapHeliocentricDistance(au, mode);
      assert.ok(current > last);
      last = current;
    }
  }
  near(mapHeliocentricDistance(5, 'true_orbit') / mapHeliocentricDistance(1, 'true_orbit'), 5);
  const radius = id => getBodyVisualRadius(p.bodyMap.get(id).spec, 'true_size');
  near(radius('sun') / radius('earth'), 109, 1);
});

test('clock counts slow foreground frames and discards time spent in hidden tabs', () => {
  const clock = new SimulationClock();
  const tick = t => clock.tick(t, true, 12, -1);
  tick(0);
  near(tick(125).simDeltaDays, -1.5);
  clock.setDocumentHidden(true);
  near(tick(225).simDeltaDays, 0);
  clock.setDocumentHidden(false);
  near(tick(7000).simDeltaDays, 0);
  near(tick(7250).simDeltaDays, -3);
});

test('flight planner bends clear of obstacles between coarse samples', () => {
  const a = new Vector3(-16, 0, 0), b = new Vector3(16, 0, 0);
  const obstacles = [{ center: new Vector3(), radius: 4.8 }, { center: new Vector3(8, 0, 0), radius: 0.8 }];
  const offset = planFlight(a, b, obstacles);
  for (let i = 0; i <= 256; i++) {
    const p = flyPoint(new Vector3(), a, b, offset, i / 256);
    for (const o of obstacles) assert.ok(p.distanceTo(o.center) > o.radius);
  }
});

test('gravity probe reverses each scene mapping and uses physical, uncompressed radii', () => {
  for (const mode of ['observatory', 'true_size', 'true_orbit']) {
    for (const radius of [0, 0.1, 0.387, 1, 5.2, 30, 60]) {
      near(radialDistanceAU(mapHeliocentricDistance(radius, mode), mode), radius, 1e-8);
    }
  }
  const earth = solarOrbitAt(1, 1);
  near(earth.circular, 29.78, 0.01);
  near(earth.escape, 42.12, 0.01);
  near(earth.period, 365.26, 0.01);
  near(earth.acceleration / solarOrbitAt(2, 1).acceleration, 4);
  near(solarOrbitAt(1, 2).circular, earth.escape);
});

test('equatorial frames are orthonormal and rotation is repeatable after an epoch jump', () => {
  const p = new SolarSystemPhysics(J2000_JD);
  p.step(4.25);
  for (const b of p.getHeliocentricBodies()) {
    const frame = equatorialFrame(b.spec.id);
    if (!frame) continue;
    const axis = new Vector3().copy(frame.pole);
    near(axis.dot(frame.node), 0);
    near(axis.length(), 1);
    near(new Vector3().copy(frame.node).length(), 1);
    near(b.rotationAngle, rotationAtEpoch(b.spec.id, J2000_JD + 4.25));
  }
});
