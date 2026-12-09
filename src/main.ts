import './styles/observatory.css';
import { dateToJulianDate } from './physics/constants';
import { SolarSystemPhysics } from './physics/integrator';
import { SolarSystemScene } from './rendering/SolarSystemScene';
import { ObservatoryHUD } from './ui/ObservatoryHUD';

function bootstrap(): void {
  const canvasRoot = document.getElementById('canvas-root');
  const labelLayer = document.getElementById('label-layer');
  const hudRoot = document.getElementById('hud-root');
  const loader = document.getElementById('loader');

  if (!canvasRoot || !labelLayer || !hudRoot) {
    throw new Error('Missing required mount containers.');
  }

  // Initialize physics engine at the live real-world UTC Julian Date!
  const physics = new SolarSystemPhysics(dateToJulianDate(new Date()));

  let hud: ObservatoryHUD | null = null;
  const scene = new SolarSystemScene(canvasRoot, labelLayer, physics, (selectedId) => {
    hud?.selectBody(selectedId, true);
  });

  hud = new ObservatoryHUD(hudRoot, physics, scene);

  // Initial graceful solar system framing
  scene.focusBody('sun', true);

  // Expose debug handle for automated verification & power users
  (window as unknown as Record<string, unknown>).__HELIOS__ = {
    physics,
    scene,
    hud,
  };

  // Smoothly dismiss loader once first frame renders
  requestAnimationFrame(() => {
    scene.render(0.016);
    if (loader) {
      setTimeout(() => loader.classList.add('is-hidden'), 180);
    }
  });

  let lastFrameTime = performance.now();
  let hudAccumulator = 0;
  let smoothFps = 60;

  function animate(now: number): void {
    requestAnimationFrame(animate);

    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    // Clamp frame delta to protect stability on tab switch
    const dt = Math.min(rawDt, 0.05);
    if (dt > 0.0001) {
      smoothFps = smoothFps * 0.92 + (1 / dt) * 0.08;
    }

    // Step symplectic N-body integrator
    if (hud && hud.isPlaying) {
      const simDeltaDays = dt * hud.daysPerSec * hud.timeDirection;
      physics.step(simDeltaDays);
    }

    // Render 3D scene & post-processing
    scene.render(dt);

    // Refresh HUD telemetry at ~16 Hz for crisp readability & zero layout thrash
    hudAccumulator += dt;
    if (hud && hudAccumulator >= 0.06) {
      hudAccumulator = 0;
      const diag = physics.computeDiagnostics();
      hud.update(diag, smoothFps);
    }
  }

  requestAnimationFrame(animate);
}

try {
  bootstrap();
} catch (err) {
  console.error('HELIOS initialization failed:', err);
  const statusEl = document.getElementById('loader-status');
  if (statusEl) {
    const msg = err instanceof Error ? err.message : String(err);
    statusEl.innerHTML = `WebGL 初始化失败：${msg} · <a href="?v=${Date.now()}" style="color:#f5b963;text-decoration:underline;">点击重试</a>`;
  }
}
