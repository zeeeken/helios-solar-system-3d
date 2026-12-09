import './styles/observatory.css';
import { dateToJulianDate } from './physics/constants';
import { SimulationClock } from './physics/clock';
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

  // Foreground-accurate frame clock (unbiased low-FPS tracking & clean background-tab recovery)
  const clock = new SimulationClock(1.5);
  document.addEventListener('visibilitychange', () => {
    clock.setDocumentHidden(document.hidden);
  });

  // Initial graceful solar system framing
  scene.focusBody('sun', true);

  // Expose debug handle for automated verification & power users
  (window as unknown as Record<string, unknown>).__HELIOS__ = {
    physics,
    scene,
    hud,
    clock,
  };

  // Smoothly dismiss loader once first frame renders
  requestAnimationFrame(() => {
    scene.render(0.016);
    if (loader) {
      setTimeout(() => loader.classList.add('is-hidden'), 180);
    }
  });

  let hudAccumulator = 0;

  function animate(now: number): void {
    requestAnimationFrame(animate);

    const tick = clock.tick(
      now,
      Boolean(hud && hud.isPlaying),
      hud ? hud.daysPerSec : 0,
      hud ? hud.timeDirection : 1
    );

    // Advance symplectic N-body integrator using true foreground elapsed time (substeps bounded in physics.step)
    if (tick.simDeltaDays !== 0) {
      physics.step(tick.simDeltaDays);
    }

    // Render 3D scene & post-processing (visual damping delta clamped separately from physics)
    scene.render(tick.visualDtSec);

    // Refresh HUD telemetry at ~16 Hz (or immediately on low-FPS frames)
    hudAccumulator += tick.foregroundDtSec > 0 ? tick.foregroundDtSec : tick.visualDtSec;
    if (hud && hudAccumulator >= 0.06) {
      hudAccumulator = 0;
      const diag = physics.computeDiagnostics();
      hud.update(diag, tick.fps);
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
