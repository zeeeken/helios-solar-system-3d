import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const offline = process.argv.includes('--offline');
const errors = [];
const server = offline ? null : await preview({
  configFile: false, preview: { host: '127.0.0.1', port: 0, open: false },
});
const app = offline ? pathToFileURL('dist/HELIOS.html').href
  : 'http://127.0.0.1:' + server.httpServer.address().port + '/';
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }),
    headless: true, args: ['--enable-unsafe-swiftshader'],
  });
  await desktop();
  await touch();
  assert.deepEqual(errors, []);
  console.log('Browser checks passed' + (offline ? ' offline.' : '.'));
} finally {
  await browser?.close();
  if (server) {
    server.httpServer.closeAllConnections();
    await server.close();
  }
}

async function open(viewport, mobile = false) {
  const page = await browser.newPage({
    viewport, hasTouch: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference', offline,
  });
  page.setDefaultTimeout(20000);
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => {
    if (message.type() === 'error' || /texture unavailable|failed to load|context lost/i.test(message.text())) {
      errors.push(message.text().slice(0, 640));
    }
  });
  page.on('response', res => { if (res.status() >= 400) errors.push(res.status() + ' ' + res.url().slice(0, 130)); });
  page.on('requestfailed', req => errors.push(req.url().slice(0, 130)));
  await page.goto(app, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__HELIOS__);
  if (!mobile) {
    await page.waitForFunction(() => window.__HELIOS__.arrival.elapsed > 0.18);
    await page.keyboard.press('Space');
  }
  await page.locator('#loader.is-hidden').waitFor({ state: 'attached' });
  await page.waitForFunction(() => {
    const s = window.__HELIOS__.scene;
    return s.milkyWayMat.uniforms.uHasMap.value > 0 &&
      s.visuals.get('pluto').mesh.material.map.image.width > 1000;
  });
  assert.equal(await page.locator('#hud-root').evaluate(el => el.inert), false);
  return page;
}

async function checkVisible(page, selector) {
  await page.waitForFunction(q => {
    const el = document.querySelector(q);
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height || b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) return false;
    return [b.top + 2, b.bottom - 2].every(y => el.contains(document.elementFromPoint(b.left + b.width / 2, y)));
  }, selector, { timeout: 4500 }).catch(() => assert.fail('Clipped control ' + selector + ' at ' + JSON.stringify(page.viewportSize())));
}

async function desktop() {
  const page = await open({ width: 1280, height: 800 });
  const click = selector => page.locator(selector).click();
  const state = () => page.evaluate(() => {
    const { hud, scene } = window.__HELIOS__;
    return [scene.focusedBodyId, hud.isPlaying, hud.daysPerSec];
  });
  await click('#btn-play');
  await click('[data-nav-id="earth"]');
  assert.deepEqual(await state(), ['earth', false, 1 / 24]);
  await click('#btn-toggle-info');
  await click('[data-jump-body="moon"]');
  await click('#close-drawer-right');
  await click('#btn-ruler');
  assert.equal(await page.inputValue('#ruler-b'), 'moon');
  const light = parseFloat(await page.textContent('#ruler-light'));
  assert.ok(light > 1 && light < 1.6);
  await click('#close-drawer-ruler');
  assert.equal((await state())[0], 'moon');
  await click('#btn-speed');
  await click('[data-speed-idx="3"]');
  await page.keyboard.press('6');
  assert.deepEqual(await state(), ['saturn', true, 12]);
  await page.keyboard.press('h');
  await click('#btn-exit-cinematic');
  await click('#btn-cinematic');
  await page.keyboard.press('h');
  assert.ok(await page.locator('#btn-toggle-info').isVisible());
  await click('#btn-tour');
  await click('#tour-next');
  await click('#tour-pause');
  assert.deepEqual(await state(), ['earth', false, 1 / 24]);
  await click('#tour-stop');
  assert.deepEqual(await state(), ['earth', true, 12]);
  await click('#btn-time');
  await click('#btn-epoch-j2000');
  assert.deepEqual(await state(), ['earth', false, 12]);
  await click('#btn-layers');
  const resolution = () => page.evaluate(() => {
    const s = window.__HELIOS__.scene;
    return [s.detail.mode, s.renderer.getPixelRatio(), s.starMaterial.uniforms.uPixelRatio.value];
  });
  await click('[data-detail="high"]');
  assert.deepEqual(await resolution(), ['high', 1, 1]);
  await click('[data-detail="eco"]');
  assert.deepEqual(await resolution(), ['eco', 0.7, 0.7]);
  await click('#close-drawer-layers');
  await page.waitForFunction(() => !window.__HELIOS__.scene.flying);
  const cameraPose = () => page.evaluate(() => {
    const s = window.__HELIOS__.scene;
    return [...s.camera.position.toArray(), ...s.controls.target.toArray()];
  });
  const pose = await cameraPose();
  const [download] = await Promise.all([page.waitForEvent('download'), click('#btn-photo')]);
  assert.match(download.suggestedFilename(), /^HELIOS-earth-2000-01-01\.png$/);
  const photo = await readFile(await download.path());
  assert.ok(photo.length > 10000);
  assert.equal(photo.subarray(1, 4).toString('ascii'), 'PNG');
  assert.deepEqual([photo.readUInt32BE(16), photo.readUInt32BE(20)], [2560, 1600]);
  assert.deepEqual(await resolution(), ['eco', 0.7, 0.7]);
  (await cameraPose()).forEach((v, i) => assert.ok(Math.abs(v - pose[i]) < 1e-8));
  await click('#btn-layers');
  await click('[data-detail="auto"]');
  assert.equal((await resolution())[0], 'auto');
  await click('#close-drawer-layers');
  await click('#btn-well');
  await click('[data-profile="side"]');
  await click('#btn-well-layers');
  await checkVisible(page, '#rng-well');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.inputValue('#rng-well'), '1.05');
  await click('#close-drawer-layers');
  await click('#btn-explore');
  await click('#btn-help');
  await click('#btn-replay');
  await page.waitForFunction(() => window.__HELIOS__.arrival.active);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__HELIOS__.arrival.active && !window.__HELIOS__.scene.flying);
  await assertRings(page);
  await assertFrames(page);
  await assertResources(page);
  await assertFlights(page);
  await page.close();
}


async function assertRings(page) {
  const rings = await page.evaluate(() => {
    const { scene: s, physics: p } = window.__HELIOS__;
    const v = s.visuals.get('saturn');
    const particles = v.ringParticles;
    const u = particles.material.uniforms;
    const radius = particles.geometry.getAttribute('aRadius').array;
    const angle = particles.geometry.getAttribute('aAngle').array;
    const sample = jd => {
      particles.update(jd, s.sunScenePos, v.root.position, v.baseRadius);
      return Array.from(angle, (a, i) => a + u.uOrbitPhase.value / radius[i] ** 1.5);
    };
    const start = sample(p.julianDate);
    const distant = sample(p.julianDate + 36525);
    const back = sample(p.julianDate);
    const misses = radius.filter(r => r * 60268 > 133423 && r * 60268 < 133745);
    return {
      gaps: misses.length, different: start.some((a, i) => a !== distant[i]),
      restored: start.every((a, i) => a === back[i]),
    };
  });
  assert.deepEqual(rings, { gaps: 0, different: true, restored: true });
}

async function assertFlights(page) {
  const measurements = await page.evaluate(() => {
    const { scene: s, physics: p } = window.__HELIOS__;
    const ids = p.bodies.map(b => b.spec.id);
    const previous = s.camera.quaternion.clone();
    let peak = 0, count = 0, closest = Infinity;
    // The first epoch reproduces a near-vertical view on the Halley → Pluto route.
    for (const jd of [2461394.1815183796, 2451545, 2473999.220125, 2462271.25]) {
      p.reset(jd);
      s.syncBodiesWithPhysics();
      s.refreshEpochOrbits();
      for (const mode of ['observatory', 'true_orbit', 'true_size']) {
        s.setScaleMode(mode);
        for (const a of ids) for (const b of ids) {
          if (a === b) continue;
          s.focusBody(a, true);
          s.focusBody(b);
          if (!s.flying) throw Error('Flight did not begin');
          for (let i = 0; i < 150 && s.flying; i++) {
            previous.copy(s.camera.quaternion);
            s.updateCamera(1 / 60);
            peak = Math.max(peak, previous.angleTo(s.camera.quaternion) * 180 / Math.PI);
            for (const v of s.visuals.values()) {
              closest = Math.min(closest, s.camera.position.distanceTo(v.root.position) / v.tiltGroup.scale.x);
            }
          }
          if (s.flying) throw Error('Flight did not finish');
          count++;
        }
      }
    }
    return { count, peak, closest };
  });
  console.log('Sampled routes, peak °/frame and nearest distance in radii', measurements);
  assert.ok(measurements.peak > 0 && measurements.peak < 6 && measurements.closest > 1);
}

async function assertFrames(page) {
  const frames = await page.evaluate(() => {
    const s = window.__HELIOS__.scene;
    s.setDetail('high');
    const gl = s.renderer.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const data = new Uint8Array(w * h * 4);
    return ['home', 'sun', 'earth', 'saturn', 'pluto', 'well'].map(id => {
      s.options.showGravityWell = id === 'well';
      if (id === 'well' || id === 'home') s.resetOverview(true);
      else s.focusBody(id, true);
      s.render(0.05);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
      // A secondary body can be partly in frame, e.g. the Moon at the left
      // edge of the J2000 Earth view. Mask every actual silhouette by testing
      // the camera-space pixel ray, including the off-axis projection.
      const m = s.camera.projectionMatrix.elements;
      const bodies = Array.from(s.visuals.values(), v => {
        const center = v.root.position.clone().applyMatrix4(s.camera.matrixWorldInverse);
        const radius = v.tiltGroup.scale.x + 2 * Math.abs(center.z) / (h * m[5]);
        return { center, tangentSq: center.lengthSq() - radius * radius };
      }).filter(({ center }) => center.z < 0);
      const sky = (x, y) => {
        const dx = ((x - 0.5) * 2 / w - 1 + m[8]) / m[0];
        const dy = ((y + 0.5) * 2 / h - 1 + m[9]) / m[5];
        const lengthSq = dx * dx + dy * dy + 1;
        for (const { center, tangentSq } of bodies) {
          const dot = center.x * dx + center.y * dy - center.z;
          if (dot > 0 && dot * dot >= tangentSq * lengthSq) return false;
        }
        return true;
      };
      let black = 0, lit = 0, square = 0;
      const runs = new Uint16Array(w + 1);
      // A planetary night side can legitimately be pure black. Check blocks
      // against the sky and separately check coverage of the whole frame.
      for (let y = 0; y < h; y++) {
        let diagonal = 0;
        for (let x = 1; x <= w; x++) {
          const i = 4 * (y * w + x - 1);
          const sum = data[i] + data[i + 1] + data[i + 2];
          const above = runs[x];
          if (sum === 0) black++;
          if (sum === 0 && sky(x, y)) {
            runs[x] = 1 + Math.min(diagonal, runs[x - 1], above);
            square = Math.max(square, runs[x]);
          } else {
            runs[x] = 0;
            if (sum >= 240) lit++;
          }
          diagonal = above;
        }
      }
      return { id, square, black, lit, pixels: w * h, error: gl.getError() };
    });
  });
  console.table(frames);
  for (const frame of frames) {
    assert.equal(frame.error, 0);
    assert.ok(frame.lit > frame.pixels * 0.00078 && frame.square < 16 && frame.black < 0.1 * frame.pixels, 'Unexpected render for ' + frame.id);
  }
}

async function assertResources(page) {
  const samples = await page.evaluate(() => {
    const { scene: s, physics } = window.__HELIOS__;
    const click = id => document.getElementById(id).click();
    const counts = [];
    s.options.showGravityWell = false;
    s.resetOverview(true);
    for (let i = 0; i < 6; i++) {
      click('btn-toggle-lab');
      click('btn-launch-body');
      s.render(0.03);
      if (physics.bodies.length !== 18 || !s.focusedBodyId.startsWith('custom_')) throw Error('Launch failed');
      click('btn-toggle-lab');
      click('btn-clear-custom');
      click('close-drawer-left');
      s.resetOverview(true);
      s.render(0.03);
      counts.push({ ...s.renderer.info.memory, count: physics.bodies.length, labels: document.querySelectorAll('.body-label').length });
    }
    return counts;
  });
  assert.equal(samples[0].count, 17);
  for (const sample of samples) assert.deepEqual(sample, samples[0]);
  console.log('After each launch/clear cycle', samples[0]);
}


async function touch() {
  const page = await open({ width: 390, height: 844 }, true);
  const tap = q => page.locator(q).tap();
  await tap('[data-nav-id="earth"]');
  await tap('#btn-ruler');
  assert.equal(await page.inputValue('#ruler-b'), 'moon');
  await tap('#close-drawer-ruler');
  await tap('#btn-well');
  await tap('#btn-probe');
  assert.equal(await page.textContent('#probe-g'), '5.930 mm/s²');
  assert.equal(await page.textContent('#probe-escape'), '42.12 km/s');
  const [x, y] = await page.evaluate(() => {
    const s = window.__HELIOS__.scene;
    s.render(0.05);
    const ndc = s.probe.group.position.clone().project(s.camera);
    return [(ndc.x + 1) * innerWidth / 2, (1 - ndc.y) * innerHeight / 2];
  });
  await page.touchscreen.tap(x, y);
  const readRadius = async () => parseFloat(await page.textContent('#probe-au'));
  assert.ok(Math.abs((await readRadius()) - 1) < 0.03);
  await page.touchscreen.tap(x - 50, y + 8);
  assert.ok((await readRadius()) < 0.8);
  await tap('[data-au="5.2"]');
  assert.equal(await readRadius(), 5.2);
  await tap('#close-drawer-probe');
  await tap('#btn-well-layers');
  await checkVisible(page, '#rng-well');
  await tap('#close-drawer-layers');
  await tap('#btn-explore');
  for (const [width, height] of [[360, 740], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await tap('[data-nav-id=saturn]');
    await checkVisible(page, '#btn-ring');
    await tap('#btn-ring');
    await checkVisible(page, '#ring-period');
    assert.equal(await page.textContent('#ring-name'), '卡西尼缝');
    await tap('[data-km="133584"]');
    assert.equal(await page.textContent('#ring-name'), '恩克缝');
    const [rx, ry] = await page.evaluate(() => {
      const s = window.__HELIOS__.scene;
      s.render(0.05);
      const v = s.visuals.get('saturn');
      // Find a visible point on the near half of the B ring.
      const local = v.ringMesh.worldToLocal(s.camera.position.clone());
      local.z = 0;
      local.setLength(108000 / 60268);
      const p = v.ringMesh.localToWorld(local).project(s.camera);
      return [(p.x + 1) * innerWidth / 2, (1 - p.y) * innerHeight / 2];
    });
    await page.touchscreen.tap(rx, ry);
    assert.equal(await page.textContent('#ring-name'), 'B 环');
    assert.ok(Math.abs(Number(await page.inputValue('#rng-ring')) - 108000) < 2500);
    await tap('#close-drawer-ring');
    await tap('[data-nav-id=uranus]');
    await tap('#btn-ring');
    assert.equal(await page.textContent('#ring-name'), 'ε 环');
    await checkVisible(page, '#ring-period');
    await tap('#close-drawer-ring');
    assert.equal(await page.evaluate(() => window.__HELIOS__.scene.onRingPick === undefined), true);
    await tap('#btn-toggle-lab');
    await tap('[data-tab=launch]');
    await checkVisible(page, '#btn-launch-body');
    await tap('[data-tab=challenge]');
    const trial = async speed => {
      await page.locator('#rng-challenge').evaluate((el, speed) => {
        el.valueAsNumber = speed;
        el.dispatchEvent(new Event('input'));
      }, speed);
      await tap('#btn-challenge');
      await page.evaluate(() => window.__HELIOS__.hud.lab.advance(12));
      await checkVisible(page, '#btn-challenge');
    };
    await trial(0.767);
    assert.match(await page.textContent('#challenge-result'), /精准命中/);
    await trial(0.85);
    assert.match(await page.textContent('#challenge-result'), /过远/);
    await tap('#trial-best-speed');
    assert.equal(Number(await page.inputValue('#rng-challenge')), 0.767);
    await tap('#trial-last-speed');
    assert.equal(Number(await page.inputValue('#rng-challenge')), 0.85);
    await tap('#close-drawer-left');
    console.log('Touch and challenge', width, height);
  }
  await page.close();
}
