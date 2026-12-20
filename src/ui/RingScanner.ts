import { DAY_IN_SECONDS, TWO_PI } from '../physics/constants';
import { EQUATOR_KM, ringMotion, ringName } from '../physics/rings';
import type { SolarSystemScene } from '../rendering/SolarSystemScene';
import type { CelestialBodySpec } from '../physics/ephemeris';

/** The miniature radial strip is read from the same map as the 3D annulus. */
export class RingScanner {
  constructor(private root: HTMLElement, private scene: SolarSystemScene, private toast: (message: string) => void) {}

  private el(id: string): HTMLElement { return this.root.querySelector('#' + id)!; }

  public open(planet: CelestialBodySpec): void {
    const profile = this.scene.ringProfile;
    if (!profile || !planet.ringInnerRatio || !planet.ringOuterRatio) return;
    const { data, width } = profile.image;
    if (!(data instanceof Uint8Array)) return;
    const canvas = this.el('ring-profile') as HTMLCanvasElement;
    canvas.width = width;
    const ctx = canvas.getContext('2d')!;
    const pixels = ctx.createImageData(width, 1);
    pixels.data.set(data);
    for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = 255 * Math.sqrt(pixels.data[i] / 255);
    ctx.putImageData(pixels, 0, 0);

    const saturn = planet.id === 'saturn';
    const zones = saturn ? [83000, 106000, 120000, 128000, 133584, 140224] : [39600, 41838, 44718, 45661, 47627, 51149];
    this.el('drawer-ring-title').textContent = planet.nameZh + ' · 环带探测';
    this.el('ring-tip').textContent = (saturn ? '卡西尼缝中仍有少量冰粒。' : '窄环已加宽，方便点选。') +
      '距离从行星中心算起。速度和周期按该处的理想圆轨道估算。';
    const slider = this.el('rng-ring') as HTMLInputElement;
    const radius = EQUATOR_KM[planet.id];
    slider.min = String(Math.round(radius * planet.ringInnerRatio));
    slider.max = String(Math.round(radius * planet.ringOuterRatio));
    const select = (km: number) => {
      slider.value = String(Math.round(km));
      const r = slider.valueAsNumber;
      const band = ringName(planet.id, r);
      const motion = Math.abs(ringMotion(planet.massSolar, r, planet.rotationPeriodHours));
      const position = r.toLocaleString('en-US') + ' km';
      slider.setAttribute('aria-valuetext', band + '，' + position);
      this.el('ring-name').textContent = band;
      this.el('ring-radius').textContent = position;
      this.el('ring-speed').textContent = (motion * r / DAY_IN_SECONDS).toFixed(2) + ' km/s';
      this.el('ring-period').textContent = (24 * TWO_PI / motion).toFixed(2) + ' 小时';
      for (const b of buttons) {
        const active = band === b.textContent;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      }
      this.scene.scanRing(r);
    };
    const buttons = zones.map(km => {
      const b = document.createElement('button');
      b.textContent = ringName(planet.id, km);
      b.type = 'button';
      b.dataset.km = String(km);
      b.onclick = () => select(km);
      return b;
    });
    this.el('ring-zones').replaceChildren(...buttons);
    slider.oninput = () => select(slider.valueAsNumber);
    this.scene.onRingPick = r => {
      if (r === null) this.toast('试试点按行星两侧的光环');
      else select(r);
    };
    select(saturn ? 120000 : 51149);
  }

  public close(): void {
    this.scene.onRingPick = undefined;
    this.scene.scanRing();
  }
}
