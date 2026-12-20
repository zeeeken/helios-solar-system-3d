import type { SolarSystemScene } from '../rendering/SolarSystemScene';

const smooth = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// Pre-render the falloff of a streak once. Its length comes from the
// difference between two perspective projections of the same particle.
function starTrail(hue: string): HTMLCanvasElement {
  const stamp = document.createElement('canvas');
  stamp.width = 192;
  stamp.height = 12;
  const ctx = stamp.getContext('2d')!;
  const ramp = ctx.createLinearGradient(0, 0, stamp.width, 0);
  ramp.addColorStop(0, hue + '00');
  ramp.addColorStop(0.46, hue + '52');
  ramp.addColorStop(0.89, hue + 'd5');
  ramp.addColorStop(1, '#fffef7');
  ctx.fillStyle = ramp;
  ctx.globalAlpha = 0.12;
  ctx.fillRect(0, 0, 192, 12);
  ctx.globalAlpha = 1;
  ctx.fillRect(0, 4, 192, 4);
  return stamp;
}

/** Finite flight corridor. Survey stars in the skybox remain at infinity. */
export class Arrival {
  private loader = document.querySelector<HTMLElement>('#loader')!;
  private skip = document.querySelector<HTMLButtonElement>('#skip-intro')!;
  private lockup = document.querySelector<HTMLElement>('.loader__lockup')!;
  private screen = document.querySelector<HTMLCanvasElement>('#transit')!;
  private app = document.querySelector<HTMLElement>('#app')!;
  private layers = document.querySelectorAll<HTMLElement>('#hud-root, #label-layer');
  private ctx = this.screen.getContext('2d');
  private elapsed = 0;
  private replaying = false;
  private trails = this.ctx ? ['#99d9ff', '#a4acff', '#ffe3a6', '#649af9', '#edf6ff'].map(starTrail) : [];
  private status = document.querySelector<HTMLElement>('#loader-status')!;
  private particles = Array.from({ length: 1160 }, (_, i) => {
    const a = i * 2.399963;
    const r = 0.045 + Math.random() ** 0.8 * 1.45;
    return { x: Math.cos(a), y: Math.sin(a), r, z: Math.random(), size: Math.random() };
  });

  public active = true;

  // At the start the eclipse fully covers the GL surface. Leave some time
  // for queued shaders and textures before the first full scene draw.
  public get needsSceneFrame(): boolean {
    return !this.active || this.replaying || this.elapsed >= 0.38;
  }

  constructor(private scene: SolarSystemScene) {
    this.status.textContent = '太 阳 系 观 测 站';
    this.skip.onclick = () => this.finish();
    document.addEventListener('keydown', (event) => {
      if (!this.active) return;
      event.stopImmediatePropagation();
      if (['Enter', 'Escape', ' '].includes(event.key)) {
        event.preventDefault();
        this.finish();
      }
    }, true);
    this.scene.controls.enabled = false;
    if (scene.reduceMotion.matches || this.skip.dataset.skip) this.finish();
    else this.draw(0);
  }

  public replay(): void {
    if (this.active) return;
    this.replaying = true;
    this.elapsed = 0;
    this.scene.resetOverview(true);
    this.scene.controls.enabled = false;
    this.active = true;
    this.loader.classList.remove('is-hidden');
    for (const animation of this.lockup.getAnimations({ subtree: true })) animation.currentTime = 0;
    this.app.classList.add('arriving');
    this.layers.forEach(el => el.inert = true);
    this.draw(0);
  }

  private finish(): void {
    if (!this.active) return;
    this.active = false;
    this.replaying = false;
    this.scene.enterSystem(1);
    this.scene.controls.enabled = true;
    this.loader.classList.add('is-hidden');
    this.layers.forEach(el => el.inert = false);
    this.app.classList.remove('arriving');
    // Release the full-viewport bitmap. A replay recreates it on demand.
    this.screen.width = this.screen.height = 1;
  }

  public advance(dt: number): void {
    if (!this.active) return;
    // A slow first shader link must not skip the title or the acceleration.
    this.elapsed += Math.min(dt, 0.1);
    const t = Math.min(1, this.elapsed / 3.85);
    if (t >= 1 || (this.scene.reduceMotion.matches && !this.replaying)) return this.finish();
    this.draw(t);
  }

  private draw(t: number): void {
    const rush = smooth(0.14, 0.55, t) * (1 - smooth(0.55, 0.91, t));
    const dissolve = smooth(0.37, 0.81, t);
    const title = 1 - smooth(0.23, 0.48, t);
    this.loader.style.setProperty('--veil', String(1 - dissolve));
    this.lockup.style.opacity = String(title);
    this.lockup.style.transform = 'scale(' + (1 + t * 0.18 + (1 - title) ** 3 * 0.8) + ')';
    this.scene.enterSystem(smooth(0.39, 1, t));
    const ctx = this.ctx;
    if (!ctx) return;
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(1.5, window.devicePixelRatio);
    if (this.screen.width !== Math.round(w * dpr) || this.screen.height !== Math.round(h * dpr)) {
      this.screen.width = Math.round(w * dpr);
      this.screen.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, w * dpr / 2, h * dpr / 2);
    ctx.clearRect(-w / 2, -h / 2, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const size = Math.hypot(w, h);
    const advance = t * 0.15 + smooth(0.17, 0.86, t) * 2.05;
    const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.42);
    flare.addColorStop(0, 'rgba(255,211,138,0.80)');
    flare.addColorStop(0.13, 'rgba(255,152,89,0.19)');
    flare.addColorStop(0.35, 'rgba(111,116,242,0.14)');
    flare.addColorStop(1, 'rgba(70,103,199,0)');
    ctx.globalAlpha = rush * rush;
    ctx.fillStyle = flare;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    const fade = 1 - smooth(0.62, 0.97, t);
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const z = ((p.z - advance + 4) % 1) * 2.8 + 0.04;
      const start = size * 0.65 * p.r / (z + 0.002 + rush * (0.18 + p.size * 0.41));
      if (Math.abs(p.x * start) > w / 2 || Math.abs(p.y * start) > h / 2) continue;
      const end = size * 0.65 * p.r / z;
      const thickness = Math.min(2.5, (0.76 + p.size * 1.3) / Math.max(0.5, z));
      ctx.globalAlpha = (0.21 + p.size * 0.77) * (1 - smooth(2.25, 2.84, z)) * fade;
      ctx.setTransform(p.x * dpr, p.y * dpr, -p.y * dpr, p.x * dpr, w * dpr / 2, h * dpr / 2);
      ctx.drawImage(this.trails[i % this.trails.length], start, -thickness * 1.5, Math.max(1.9, end - start), thickness * 3);
    }
  }
}
