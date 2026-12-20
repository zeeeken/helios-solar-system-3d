import {
  AU_IN_KM, C_KMS, HALLEY_2061_JD, HALLEY_2061_JUMP_LEAD_DAYS,
  J2000_JD, dateToJulianDate, formatJulianDate, julianDateToDate,
} from '../physics/constants';
import type { SimulationBody, SolarSystemPhysics, SystemDiagnostics } from '../physics/integrator';
import type { CameraMode, SolarSystemScene } from '../rendering/SolarSystemScene';
import { SCALE_MODE_META, radialDistanceAU, type ScaleMode } from '../rendering/scale';
import type { DetailMode } from '../rendering/Detail';
import type { Arrival } from './Arrival';
import { icon, type Icon } from './icons';
import { NAV_IDS, shell, SPEED_PRESETS, TOUR } from './markup';
import { Soundscape } from './Soundscape';
import { ExperimentLab } from './ExperimentLab';
import { RingScanner } from './RingScanner';
import { solarOrbitAt } from '../physics/experiment';

export { SPEED_PRESETS } from './markup';

const CATEGORY_ZH: Record<string, string> = {
  star: 'G2V 恒星', planet: '行星', dwarf: '矮行星', moon: '天然卫星', comet: '彗星', custom: '实验天体',
};
const OPENERS = {
  left: 'btn-toggle-lab', right: 'btn-toggle-info', time: 'btn-time',
  help: 'btn-help', layers: 'btn-layers', ruler: 'btn-ruler', probe: 'btn-probe', ring: 'btn-ring',
};
type Panel = keyof typeof OPENERS;

export class ObservatoryHUD {
  public isPlaying = true;
  public timeDirection: 1 | -1 = 1;
  public daysPerSec = 1;
  private manualSpeed = false;
  private instrumentOrigin?: { id: string; overview: boolean };
  private current: Panel | null = null;
  private shellEl: HTMLElement;
  private inspectorBodyEl: HTMLElement;
  private lab: ExperimentLab;
  private rings: RingScanner;
  private cinematicMode = false;
  private sound = new Soundscape();
  private toastTimer = 0;
  private tourIndex = -1;
  private tourElapsed = 0;
  private tourPaused = false;
  private beforeTour?: { isPlaying: boolean; daysPerSec: number; timeDirection: 1 | -1 };
  private lastInspectorBodyId = '';
  private teleSpeedEl: HTMLElement | null = null;
  private teleDistEl: HTMLElement | null = null;
  private teleDistSubEl: HTMLElement | null = null;
  private teleAccEl: HTMLElement | null = null;
  private teleEccEl: HTMLElement | null = null;
  private teleEccSubEl: HTMLElement | null = null;
  private teleEccCardEl: HTMLElement | null = null;

  constructor(private root: HTMLElement, private physics: SolarSystemPhysics, private scene: SolarSystemScene, arrival: Arrival) {
    root.innerHTML = shell(physics);
    this.shellEl = this.el('hud-shell');
    this.inspectorBodyEl = this.el('inspector-body');
    this.rings = new RingScanner(root, scene, msg => this.toast(msg));
    this.lab = new ExperimentLab(root, physics, scene, (id) => this.navigate(id), () => this.overview(),
      () => this.selectBody(scene.focusedBodyId, false));
    for (const [key, id] of Object.entries(OPENERS)) {
      this.el(id).setAttribute('aria-controls', 'drawer-' + key);
      this.on(id, () => this.toggle(key as Panel));
      this.on('close-drawer-' + key, () => this.panel(null));
    }
    this.on('btn-scale', () => this.toggle('layers'));
    this.on('btn-speed', () => this.toggle('time'));
    this.on('btn-replay', () => {
      this.overview(true);
      arrival.replay();
    });
    this.on('btn-explore', () => this.overview(true));
    this.on('btn-reset-view', () => this.overview());
    this.on('brand', () => this.overview(true));
    this.on('btn-zoom-in', () => this.scene.zoom(0.74));
    this.on('btn-zoom-out', () => this.scene.zoom(1 / 0.74));
    this.on('btn-cinematic', () => this.cinematic());
    this.on('btn-exit-cinematic', () => this.cinematic());
    this.on('btn-photo', () => void this.photograph());
    this.on('btn-sound', async () => {
      try {
        const on = await this.sound.toggle();
        this.setTool('btn-sound', on ? 'sound' : 'mute', on ? '关闭环境音' : '开启环境音');
        this.el('btn-sound').classList.toggle('is-active', on);
      } catch { this.toast('此浏览器无法播放环境音'); }
    });
    this.el('btn-full').hidden = !document.fullscreenEnabled;
    this.on('btn-full', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { this.toast('当前浏览器限制了全屏显示'); }
    });
    document.addEventListener('fullscreenchange', () => {
      const active = !!document.fullscreenElement;
      this.setTool('btn-full', active ? 'exit' : 'enter', active ? '退出全屏' : '全屏');
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-nav-id]').forEach(btn => {
      const id = btn.dataset.navId!;
      btn.onclick = () => this.navigate(id);
      btn.onpointerenter = e => { if (e.pointerType === 'mouse') this.scene.highlight(id); };
      btn.onpointerleave = () => this.scene.highlight('');
      btn.onfocus = () => this.scene.highlight(id);
      btn.onblur = () => this.scene.highlight('');
    });
    this.bindLayers();
    this.bindTransport();
    this.bindTour();
    this.bindKeyboard();
    this.bindRuler();
    this.bindProbe();
    this.selectBody('sun', false);
    this.panel(null);
    this.update(physics.computeDiagnostics(), 0);
    window.addEventListener('resize', () => this.resize());
    const drawerObserver = new ResizeObserver(() => this.resize());
    this.root.querySelectorAll('.drawer').forEach(el => drawerObserver.observe(el));
  }

  private el(id: string): HTMLElement { return this.root.querySelector<HTMLElement>('#' + id)!; }
  private input(id: string): HTMLInputElement { return this.el(id) as HTMLInputElement; }
  private on(id: string, fn: () => void): void { this.el(id).addEventListener('click', fn); }
  private each(selector: string, fn: (btn: HTMLButtonElement) => void): void {
    this.root.querySelectorAll<HTMLButtonElement>(selector).forEach(btn => btn.addEventListener('click', () => fn(btn)));
  }

  private setTool(id: string, glyph: Icon, label: string): void {
    const b = this.el(id);
    b.innerHTML = icon(glyph);
    b.title = label;
    b.setAttribute('aria-label', label);
  }

  private toast(text: string): void {
    const el = this.el('toast');
    el.textContent = text;
    el.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.remove('show'), 2700);
  }

  private async photograph(): Promise<void> {
    try {
      const subject = this.scene.isOverview ? 'solar-system' : this.scene.focusedBodyId;
      const date = julianDateToDate(this.physics.julianDate).toISOString().slice(0, 10);
      const blob = await this.scene.capture();
      if (!blob) throw Error();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `HELIOS-${subject}-${date}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 15000);
      this.toast('已生成无界面照片');
    } catch { this.toast('照片生成失败，请重新尝试'); }
  }

  private resize(): void {
    const panel = this.current && this.el('drawer-' + this.current);
    const bottom = innerWidth < 760 && innerHeight > 520;
    const rightInset = panel && !bottom ? panel.offsetWidth + 20 : 0;
    const bottomInset = panel && bottom ? Math.max(0, panel.offsetHeight - 96) : 0;
    this.scene.setPanelInset(rightInset, bottomInset);
  }
  private toggle(key: Panel): void { this.panel(key === this.current ? null : key); }
  private panel(next: Panel | null): void {
    if (next && this.tourIndex >= 0) this.stopTour();
    if (this.cinematicMode && next) this.cinematic();
    const previous = this.current;
    this.current = next;
    this.shellEl.classList.toggle('is-open', !!next);
    for (const [key, id] of Object.entries(OPENERS)) {
      this.el('drawer-' + key).hidden = key !== next;
      this.el(id).setAttribute('aria-expanded', String(key === next));
      this.el(id).classList.toggle('is-active', key === next);
    }
    if (previous === 'left' && next !== 'left') this.lab.leave();
    if (previous === 'ruler' && next !== 'ruler') this.scene.setRuler(null);
    if (previous === 'ring' && next !== 'ring') this.rings.close();
    if (next === 'ring') this.rings.open(this.physics.bodyMap.get(this.scene.focusedBodyId)!.spec);
    this.root.parentElement!.classList.toggle('probing', next === 'probe' || next === 'ring');
    if (previous === 'probe' || next === 'probe') {
      this.scene.probe.active = next === 'probe';
      if (this.scene.probe.active) {
        const mode = this.scene.options.scaleMode;
        const maximum = radialDistanceAU(0.9 * (mode === 'true_orbit' ? 425 : 170), mode);
        this.input('rng-probe').max = Math.log10(maximum).toFixed(4);
        if (this.scene.probe.radiusAU > maximum) this.scene.probe.preset(1);
        this.updateProbe();
      }
    }
    if (this.instrumentOrigin && previous !== next) {
      const { id, overview } = this.instrumentOrigin;
      this.instrumentOrigin = undefined;
      if (this.scene.isOverview) {
        if (overview || !this.physics.bodyMap.has(id)) this.scene.resetOverview();
        else this.scene.focusBody(id);
        this.selectBody(this.scene.focusedBodyId, false);
      }
    }
    if ((next === 'ruler' || next === 'left') && !this.instrumentOrigin) {
      this.instrumentOrigin = { id: this.scene.focusedBodyId, overview: this.scene.isOverview };
    }
    if (next === 'ruler') this.setupRuler();
    if (next === 'left') {
      this.lab.open();
      this.selectBody(this.scene.focusedBodyId, false);
    }
    if (next === 'time') this.input('epoch-date').value = julianDateToDate(this.physics.julianDate).toISOString().slice(0, 10);
    if (next) this.el('drawer-' + next).querySelector('.drawer-body')!.scrollTop = 0;
    if (previous && !next && this.el('drawer-' + previous).contains(document.activeElement)) {
      this.el(OPENERS[previous]).focus({ preventScroll: true });
    }
    this.resize();
    this.modes();
    if (next === 'probe') this.scene.fitProbe();
  }

  private cinematic(): void {
    if (!this.cinematicMode) this.panel(null);
    this.cinematicMode = !this.cinematicMode;
    this.shellEl.classList.toggle('is-cinematic', this.cinematicMode);
    this.scene.options.showLabels = !this.cinematicMode && this.input('chk-labels').checked;
    this.root.querySelectorAll<HTMLElement>('.hud-top,.hud-bottom,.view-tools,.planet-nav,.tour-card,.well-tools')
      .forEach(el => el.inert = this.cinematicMode);
  }

  private modes(): void {
    const touring = this.tourIndex >= 0;
    const well = this.scene.options.showGravityWell;
    this.input('chk-well').checked = well;
    this.el('btn-well').setAttribute('aria-pressed', String(well && this.current !== 'left'));
    this.el('btn-tour').setAttribute('aria-pressed', String(touring));
    this.el('btn-explore').setAttribute('aria-pressed', String(!well && !touring && this.current !== 'left'));
    this.el('btn-toggle-lab').setAttribute('aria-pressed', String(this.current === 'left'));
    this.root.querySelector<HTMLElement>('.well-tools')!.hidden = !well || !this.scene.isOverview || !!this.current;
    this.el('btn-ring').hidden = touring || !!this.current || !this.scene.ringProfile;
    this.root.querySelector<HTMLElement>('.tour-card')!.hidden = !touring;
    this.shellEl.classList.toggle('touring', touring);
  }

  private overview(clearWell = false): void {
    this.stopTour();
    this.panel(null);
    if (clearWell) this.scene.setGravityWell(false);
    else this.scene.resetOverview();
    this.selectBody('sun', false);
  }

  private navigate(id: string): void {
    this.stopTour();
    if (this.current !== 'right' || innerWidth < 980) this.panel(null);
    this.scene.focusBody(id);
    this.selectBody(id, false);
  }

  public selectBody(bodyId: string, fromScene = true): void {
    const body = this.physics.bodyMap.get(bodyId);
    if (!body) return;
    if (fromScene) {
      this.stopTour();
      if (this.current !== 'right' || innerWidth < 980) this.panel(null);
    }
    const overview = this.scene.isOverview;
    this.adaptSpeed();
    this.root.querySelectorAll<HTMLButtonElement>('[data-nav-id]').forEach(b => {
      const active = !overview && b.dataset.navId === bodyId;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
      if (active && innerWidth < 760) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    this.el('focus-name').textContent = overview ? '太阳系' : body.spec.nameZh.split(' · ')[0];
    this.el('focus-en').textContent = overview ? 'SOLAR SYSTEM' : body.spec.name.toUpperCase();
    this.renderInspectorStatic(body);
    this.updateLiveTelemetry(body);
    this.sound.tune(Math.max(0, this.physics.bodies.indexOf(body)));
    this.modes();
  }

  private bindLayers(): void {
    const setWell = (on: boolean) => {
      this.stopTour();
      this.scene.setGravityWell(on);
      this.root.querySelectorAll('[data-profile]').forEach(b => b.classList.toggle('is-active', b.getAttribute('data-profile') === 'overview'));
      this.selectBody('sun', false);
    };
    this.on('btn-well', () => {
      this.panel(null);
      setWell(!this.scene.options.showGravityWell || !this.scene.isOverview);
    });
    this.on('btn-well-layers', () => {
      this.panel('layers');
      const slider = this.input('rng-well');
      slider.focus({ preventScroll: true });
      slider.parentElement!.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    this.each('[data-profile]', b => {
      this.scene.viewWellProfile(b.dataset.profile === 'side');
      this.root.querySelectorAll('[data-profile]').forEach(btn => btn.classList.toggle('is-active', b === btn));
    });
    this.each('[data-scale]', b => {
      const mode = b.dataset.scale as ScaleMode;
      this.root.querySelectorAll('[data-scale]').forEach(button => button.classList.toggle('is-active', b === button));
      this.el('scale-title').textContent = b.textContent;
      this.el('scale-desc').textContent = SCALE_MODE_META[mode].descZh;
      this.scene.setScaleMode(mode);
    });
    this.each('[data-detail]', b => {
      this.scene.setDetail(b.dataset.detail as DetailMode);
      this.root.querySelectorAll('[data-detail]').forEach(el => el.classList.toggle('is-active', el === b));
    });
    const options = this.scene.options;
    const check = (name: string, apply: (checked: boolean) => void) => {
      const el = this.input('chk-' + name);
      el.onchange = () => apply(el.checked);
    };
    check('well', setWell);
    check('fx', v => options.showEffects = v);
    check('grid', v => options.showEclipticGrid = v);
    check('labels', v => options.showLabels = v && !this.cinematicMode);
    check('belts', v => options.showBelts = v);
    check('orbits', v => options.showTrails = options.showOrbits = v);
    check('vectors', v => options.showVectors = v);
    check('bary', v => {
      options.showBarycenter = v;
      if (v) {
        this.scene.focusBody('sun');
        this.selectBody('sun', false);
      }
    });
    check('kepler', v => {
      options.showKeplerArea = v;
      if (v) {
        // A close-up of Mercury would hide the wedges and the other end of the radius.
        this.scene.resetOverview();
        this.selectBody('sun', false);
        this.toast('已在全景标出水星的等时扫掠区');
      }
    });
    const sky = this.input('rng-sky'), depth = this.input('rng-well');
    sky.oninput = () => {
      this.el('val-sky').textContent = sky.value + '%';
      this.scene.setSkyBrightness(sky.valueAsNumber / 100);
    };
    depth.oninput = () => {
      this.el('val-well').textContent = depth.valueAsNumber.toFixed(2) + '×';
      if (!options.showGravityWell) setWell(true);
      this.scene.wellDepth = depth.valueAsNumber;
    };
    depth.onchange = () => {
      if (options.showGravityWell && this.scene.isOverview) this.scene.resetOverview();
    };
    this.on('btn-reset-layers', () => {
      this.el('drawer-layers').querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach(el => {
        if (el.checked !== el.defaultChecked) el.click();
      });
      sky.value = '100';
      sky.dispatchEvent(new Event('input'));
      depth.value = '1';
      this.scene.wellDepth = 1;
      this.el('val-well').textContent = '1.00×';
      this.root.querySelector<HTMLElement>('[data-scale="observatory"]')!.click();
      this.root.querySelector<HTMLElement>('[data-detail="auto"]')!.click();
    });
  }

  private bindTransport(): void {
    const reverse = () => {
      this.stopTour();
      this.timeDirection = this.timeDirection === 1 ? -1 : 1;
      this.syncTransportUI();
    };
    this.on('btn-reverse', reverse);
    this.on('btn-step-direction', reverse);
    this.on('btn-play', () => {
      if (this.tourIndex >= 0) return this.el('tour-pause').click();
      this.isPlaying = !this.isPlaying;
      this.syncTransportUI();
    });
    const speed = (index: number) => {
      this.stopTour();
      this.manualSpeed = true;
      this.daysPerSec = SPEED_PRESETS[Math.min(SPEED_PRESETS.length - 1, Math.max(0, index))].daysPerSec;
      this.isPlaying = true;
      this.syncTransportUI();
    };
    this.each('[data-speed-idx]', b => {
      speed(Number(b.dataset.speedIdx));
      this.panel(null);
    });
    this.on('btn-slower', () => speed(this.speedIndex() - 1));
    this.on('btn-faster', () => speed(this.speedIndex() + 1));
    this.each('[data-step]', b => {
      this.isPlaying = false;
      this.physics.step(Number(b.dataset.step));
      this.syncTransportUI();
    });

    const jump = (jd: number, halley = false) => {
      this.stopTour();
      this.panel(null);
      const overview = this.scene.isOverview || this.scene.focusedBodyId.startsWith('custom_');
      this.physics.reset(jd);
      this.lab.reset();
      this.scene.syncBodiesWithPhysics();
      this.scene.refreshEpochOrbits();
      if (halley) {
        this.scene.options.cameraMode = 'free';
        this.scene.options.showGravityWell = false;
        this.timeDirection = 1;
        this.manualSpeed = false;
        this.daysPerSec = 1;
        this.isPlaying = true;
        this.navigate('halley');
        this.toast('哈雷回归 · 距预计近日点还有 35 天');
      } else {
        this.isPlaying = false;
        if (overview) this.overview();
        else this.navigate(this.scene.focusedBodyId);
      }
      this.syncTransportUI();
      this.update(this.physics.computeDiagnostics(), 0);
    };
    this.on('btn-epoch-now', () => jump(dateToJulianDate(new Date())));
    this.on('btn-epoch-j2000', () => jump(J2000_JD));
    this.on('btn-epoch-halley', () => jump(HALLEY_2061_JD - HALLEY_2061_JUMP_LEAD_DAYS, true));
    this.el('date-form').onsubmit = e => {
      e.preventDefault();
      const date = this.input('epoch-date').valueAsDate;
      if (date) jump(dateToJulianDate(date));
    };
    this.syncTransportUI();
  }

  private speedIndex(): number {
    return SPEED_PRESETS.findIndex(p => p.daysPerSec === this.daysPerSec);
  }

  private adaptSpeed(): void {
    if (this.manualSpeed || this.tourIndex >= 0) return;
    const body = this.physics.bodyMap.get(this.scene.focusedBodyId);
    const detail = !this.scene.isOverview && body && ['planet', 'moon', 'dwarf'].includes(body.spec.category);
    const rate = detail ? 1 / 24 : 1;
    if (this.daysPerSec === rate) return;
    this.daysPerSec = rate;
    this.syncTransportUI();
  }

  private syncTransportUI(): void {
    this.setTool('btn-play', this.isPlaying ? 'pause' : 'play', this.isPlaying ? '暂停 (Space)' : '播放 (Space)');
    const dir = this.timeDirection < 0;
    this.el('btn-reverse').classList.toggle('is-active', dir);
    this.el('btn-reverse').setAttribute('aria-pressed', String(dir));
    this.el('btn-step-direction').textContent = dir ? '正向运行' : '反向运行';
    const index = this.speedIndex();
    this.el('btn-speed').firstElementChild!.textContent = (dir ? '− ' : '') + SPEED_PRESETS[index].label;
    this.root.querySelectorAll('[data-speed-idx]').forEach((button, i) => button.classList.toggle('is-active', i === index));
    (this.el('btn-slower') as HTMLButtonElement).disabled = index === 0;
    (this.el('btn-faster') as HTMLButtonElement).disabled = index === SPEED_PRESETS.length - 1;
  }

  private bindTour(): void {
    this.on('btn-tour', () => {
      if (this.tourIndex >= 0) return this.stopTour();
      this.panel(null);
      this.scene.options.showGravityWell = false;
      this.scene.options.cameraMode = 'free';
      this.beforeTour = { isPlaying: this.isPlaying, daysPerSec: this.daysPerSec, timeDirection: this.timeDirection };
      this.timeDirection = 1;
      this.daysPerSec = 1 / 24;
      this.visit(0);
    });
    this.on('tour-prev', () => this.visit(Math.max(0, this.tourIndex - 1)));
    this.on('tour-next', () => this.visit(this.tourIndex + 1));
    this.on('tour-pause', () => this.pauseTour(!this.tourPaused));
    this.on('tour-stop', () => this.stopTour());
    this.scene.controls.addEventListener('start', () => {
      if (this.tourIndex >= 0 && !this.tourPaused) this.pauseTour(true);
    });
  }

  private visit(index: number): void {
    if (index >= TOUR.length) {
      this.overview();
      this.toast('巡游结束 · 已返回太阳系全景');
      return;
    }
    this.tourIndex = index;
    this.tourElapsed = 0;
    const [id, title, note] = TOUR[index];
    this.el('tour-count').textContent = `${String(index + 1).padStart(2, '0')} / ${TOUR.length}　·　${this.physics.bodyMap.get(id)!.spec.nameZh}`;
    this.el('tour-title').textContent = title;
    this.el('tour-note').textContent = note;
    (this.el('tour-prev') as HTMLButtonElement).disabled = index === 0;
    this.scene.focusBody(id);
    this.selectBody(id, false);
    this.pauseTour(false);
  }

  private pauseTour(paused: boolean): void {
    this.tourPaused = paused;
    this.isPlaying = !paused;
    this.setTool('tour-pause', paused ? 'play' : 'pause', paused ? '继续巡游' : '暂停巡游');
    this.scene.orbitRate = paused ? 0 : -0.062;
    this.syncTransportUI();
  }

  private stopTour(): void {
    if (this.tourIndex < 0) return;
    this.scene.orbitRate = 0;
    this.tourIndex = -1;
    if (this.beforeTour) Object.assign(this, this.beforeTour);
    this.adaptSpeed();
    this.syncTransportUI();
    this.modes();
  }

  public advance(seconds: number): void {
    if (this.current === 'left') this.lab.advance(seconds);
    if (this.tourIndex < 0 || this.tourPaused || this.scene.flying) return;
    this.tourElapsed += seconds;
    this.el('tour-progress').style.transform = `scaleX(${Math.min(1, this.tourElapsed / 9)})`;
    if (this.tourElapsed >= 9) this.visit(this.tourIndex + 1);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      if (e.key === 'Escape') {
        if (this.cinematicMode) this.cinematic();
        else if (this.current) this.panel(null);
        else if (this.tourIndex >= 0) this.stopTour();
        return;
      }
      if (e.target instanceof HTMLElement && e.target.matches('input,textarea,select,[contenteditable]')) return;
      const k = e.key.toLowerCase();
      if (e.code === 'Space') {
        if (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible') && this.current) return;
        e.preventDefault();
        this.el('btn-play').click();
      } else if (k === 'h') this.cinematic();
      else if (k === 'p') void this.photograph();
      else if (k === 'r') this.overview();
      else if (k === 'c') this.navigate('halley');
      else if (/^\d$/.test(k)) this.navigate(NAV_IDS[Number(k)]);
      else if (k === '?') this.toggle('help');
      else if (this.tourIndex >= 0 && k === 'arrowright') this.el('tour-next').click();
      else if (this.tourIndex >= 0 && k === 'arrowleft') this.el('tour-prev').click();
    });
  }

  private bindRuler(): void {
    this.el('ruler-a').onchange = () => this.changeRuler('a');
    this.el('ruler-b').onchange = () => this.changeRuler('b');
    this.on('btn-fit', () => this.changeRuler('a'));
  }

  private bindProbe(): void {
    this.each('[data-au]', b => {
      this.scene.probe.preset(Number(b.dataset.au));
      this.updateProbe();
      this.scene.fitProbe();
    });
    this.input('rng-probe').oninput = () => {
      this.scene.probe.radiusAU = 10 ** this.input('rng-probe').valueAsNumber;
      this.updateProbe();
      this.scene.fitProbe();
    };
    this.scene.probe.onPick = hit => {
      if (hit) this.updateProbe();
      else this.toast('请点按可见的势井网格');
    };
  }

  private updateProbe(): void {
    const radius = this.scene.probe.radiusAU;
    const mass = this.physics.solarMassMultiplier;
    const reading = solarOrbitAt(radius, mass);
    const slider = this.input('rng-probe');
    slider.valueAsNumber = Math.log10(radius);
    this.el('probe-au').textContent = radius.toFixed(3) + ' AU';
    slider.setAttribute('aria-valuetext', this.el('probe-au').textContent!);
    this.el('probe-g').textContent = (reading.acceleration * 1000).toPrecision(4) + ' mm/s²';
    this.el('probe-orbit').textContent = reading.circular.toFixed(2) + ' km/s';
    this.el('probe-escape').textContent = reading.escape.toFixed(2) + ' km/s';
    this.el('probe-mass').textContent = mass.toFixed(2) + ' M☉';
    this.el('probe-period').textContent = reading.period > 730.5 ?
      (reading.period / 365.25).toFixed(2) + ' 年' : reading.period.toFixed(2) + ' 天';
    this.root.querySelectorAll<HTMLButtonElement>('[data-au]').forEach(b =>
      b.classList.toggle('is-active', Math.abs(Number(b.dataset.au) - radius) < 0.0005));
  }

  private setupRuler(): void {
    const options = this.physics.bodies.map(b => `<option value="${b.spec.id}">${b.spec.nameZh}</option>`).join('');
    this.el('ruler-a').innerHTML = this.el('ruler-b').innerHTML = options;
    this.input('ruler-a').value = 'earth';
    this.input('ruler-b').value = this.scene.focusedBodyId === 'earth' ? 'moon' : this.scene.focusedBodyId;
    this.changeRuler('a');
  }

  private changeRuler(first: 'a' | 'b'): void {
    const a = this.input('ruler-a'), b = this.input('ruler-b');
    if (a.value === b.value) (first === 'a' ? b : a).value = a.value === 'earth' ? 'sun' : 'earth';
    this.scene.setRuler([a.value, b.value]);
    this.selectBody(this.scene.focusedBodyId, false);
    this.updateRuler();
  }

  private updateRuler(): void {
    const a = this.physics.bodyMap.get(this.input('ruler-a').value);
    const b = this.physics.bodyMap.get(this.input('ruler-b').value);
    if (!a || !b) return;
    const au = Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y, a.pos.z - b.pos.z);
    const seconds = au * AU_IN_KM / C_KMS;
    const h = Math.floor(seconds / 3600), m = Math.floor(seconds / 60) % 60;
    this.el('ruler-km').textContent = Math.round(au * AU_IN_KM).toLocaleString('en-US') + ' km';
    this.el('ruler-au').textContent = au.toFixed(5) + ' AU';
    this.el('ruler-light').textContent = (h ? h + '时 ' : '') + (m ? m + '分 ' : '') + (seconds % 60).toFixed(2) + '秒';
  }

  private renderInspectorStatic(body: SimulationBody): void {
    this.lastInspectorBodyId = body.spec.id;
    const s = body.spec;

    // Find moons belonging to this body, or parent planet if this is a moon
    const childMoons = this.physics.bodies.filter((b) => b.spec.parentId === s.id && b.spec.category === 'moon');
    const parentBody = s.parentId && s.category === 'moon' ? this.physics.bodyMap.get(s.parentId) : null;

    let relationHTML = '';
    if (childMoons.length > 0) {
      relationHTML = `
        <div class="section-block">
          <div class="section-label"><span>天然卫星系统</span><span>MOONS (${childMoons.length})</span></div>
          <div class="moon-chips">
            ${childMoons
              .map(
                (m) =>
                  `<button class="moon-chip" type="button" data-jump-body="${m.spec.id}">${m.spec.nameZh}</button>`
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (parentBody) {
      relationHTML = `
        <div class="section-block">
          <div class="section-label"><span>所属行星系统</span><span>HOST</span></div>
          <div class="moon-chips">
            <button class="moon-chip" type="button" data-jump-body="${parentBody.spec.id}">← 返回 ${parentBody.spec.nameZh}</button>
          </div>
        </div>
      `;
    }

    const rotHours = s.rotationPeriodHours;
    const rotStr =
      rotHours === 0
        ? '—'
        : Math.abs(rotHours) >= 48
          ? `${(Math.abs(rotHours) / 24).toFixed(2)} 天${rotHours < 0 ? ' (逆转)' : ''}`
          : `${Math.abs(rotHours).toFixed(2)} 小时${rotHours < 0 ? ' (逆转)' : ''}`;

    const effectivePeriodDays =
      s.orbitalPeriodDays > 0 ? s.orbitalPeriodDays : body.telemetry.orbitalPeriodDays;
    const periodStr =
      s.id === 'sun'
        ? '中心恒星'
        : !Number.isFinite(effectivePeriodDays) || effectivePeriodDays <= 0
          ? '双曲线逃逸'
          : effectivePeriodDays > 700
            ? `${(effectivePeriodDays / 365.25).toFixed(2)} 地球年`
            : `${effectivePeriodDays.toFixed(2)} 天`;

    const massStr =
      s.massKg >= 1e29
        ? `${(s.massKg / 1e30).toFixed(3)} × 10³⁰ kg`
        : s.massKg >= 1e24
          ? `${(s.massKg / 5.97219e24).toFixed(2)} M⊕`
          : `${s.massKg.toExponential(2)} kg`;

    const camMode = this.scene.options.cameraMode;

    this.inspectorBodyEl.innerHTML = `
      <div class="body-hero">
        <i class="planet-mini body-symbol mini-${s.id}" style="--planet:${s.colorHex}"></i>
        <div class="body-hero__titles">
          <h2>${s.nameZh}</h2>
          <div class="body-hero__meta">
            <span>${s.name}</span>
            <span class="cat-tag">${CATEGORY_ZH[s.category] ?? s.category}</span>
          </div>
        </div>
      </div>

      ${relationHTML}
      <div class="section-block">
        <div class="section-label"><span>观测机位</span><span>CAMERA</span></div>
        <div class="segmented" id="cam-mode-seg">
          <button type="button" data-cam="free" class="${camMode === 'free' ? 'is-active' : ''}">自由环绕</button>
          <button type="button" data-cam="sun_locked" class="${camMode === 'sun_locked' ? 'is-active' : ''}">向阳锁定</button>
          <button type="button" data-cam="top_down" class="${camMode === 'top_down' ? 'is-active' : ''}">黄极俯视</button>
        </div>
      </div>

      <div class="telemetry-grid">
        <div class="tele-card">
          <span class="tele-card__label">实时轨道速率 v</span>
          <span class="tele-card__val" id="tele-speed">—</span>
          <span class="tele-card__sub">相对参考中心</span>
        </div>
        <div class="tele-card">
          <span class="tele-card__label">${s.category === 'moon' ? '距母星中心' : s.id === 'sun' ? '距太阳系质心' : '瞬时日心距 r'}</span>
          <span class="tele-card__val" id="tele-dist">—</span>
          <span class="tele-card__sub" id="tele-dist-sub">—</span>
        </div>
        <div class="tele-card">
          <span class="tele-card__label">实时引力加速度</span>
          <span class="tele-card__val" id="tele-acc">—</span>
          <span class="tele-card__sub">瞬时加速度</span>
        </div>
        <div class="tele-card" id="tele-ecc-card">
          <span class="tele-card__label">瞬时偏心率 e</span>
          <span class="tele-card__val" id="tele-ecc">—</span>
          <span class="tele-card__sub" id="tele-ecc-sub">—</span>
        </div>
      </div>

      <div class="spec-list">
        <div class="spec-row"><span>物理质量</span><span id="spec-mass">${massStr}</span></div>
        <div class="spec-row"><span>平均半径</span><span>${s.radiusKm.toLocaleString('en-US')} km</span></div>
        <div class="spec-row"><span>自转轴倾角</span><span>${s.obliquityDeg.toFixed(2)}°</span></div>
        <div class="spec-row"><span>自转周期</span><span>${rotStr}</span></div>
        <div class="spec-row"><span>公转周期</span><span>${periodStr}</span></div>
        <div class="spec-row"><span>表面重力 / 逃逸速度</span><span>${s.surfaceGravityMs2.toFixed(2)} m/s² · ${s.escapeVelocityKms.toFixed(2)} km/s</span></div>
        <div class="spec-row"><span>参考温度</span><span>${s.meanTempK} K (${s.meanTempK - 273} °C)</span></div>
      </div>

      <div class="summary-card">
        <strong>物理与成分特征</strong>
        <div style="color:#d6deec; margin-bottom:6px; font-size:11px;">${s.compositionZh}</div>
        ${s.summaryZh}
      </div>
    `;

    this.teleSpeedEl = this.inspectorBodyEl.querySelector('#tele-speed');
    this.teleDistEl = this.inspectorBodyEl.querySelector('#tele-dist');
    this.teleDistSubEl = this.inspectorBodyEl.querySelector('#tele-dist-sub');
    this.teleAccEl = this.inspectorBodyEl.querySelector('#tele-acc');
    this.teleEccEl = this.inspectorBodyEl.querySelector('#tele-ecc');
    this.teleEccSubEl = this.inspectorBodyEl.querySelector('#tele-ecc-sub');
    this.teleEccCardEl = this.inspectorBodyEl.querySelector('#tele-ecc-card');

    // Bind camera mode buttons
    const camBtns = this.inspectorBodyEl.querySelectorAll<HTMLButtonElement>('#cam-mode-seg button');
    camBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.cam as CameraMode;
        camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        this.scene.setCameraMode(mode);
        if (innerWidth < 980) this.panel(null);
      });
    });

    // Bind moon / parent jump chips
    this.inspectorBodyEl.querySelectorAll<HTMLButtonElement>('[data-jump-body]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.jumpBody!;
        this.navigate(id);
      });
    });
  }

  private updateLiveTelemetry(body: SimulationBody): void {
    const t = body.telemetry;
    if (this.teleSpeedEl) {
      this.teleSpeedEl.textContent = `${t.speedKms.toFixed(2)} km/s`;
    }
    if (this.teleDistEl && this.teleDistSubEl) {
      if (body.spec.category === 'moon' || body.spec.id === 'sun') {
        const km = t.distanceMkm * 1e6;
        this.teleDistEl.textContent =
          km >= 1e6 ? `${(km / 1e6).toFixed(2)} M km` : `${Math.round(km).toLocaleString('en-US')} km`;
        this.teleDistSubEl.textContent = `${t.distanceAU.toFixed(5)} AU`;
      } else {
        this.teleDistEl.textContent = `${t.distanceAU.toFixed(4)} AU`;
        this.teleDistSubEl.textContent = `${t.distanceMkm.toFixed(1)} 百万 km`;
      }
    }
    if (this.teleAccEl) {
      this.teleAccEl.textContent =
        t.accelMs2 >= 0.1
          ? `${t.accelMs2.toFixed(3)} m/s²`
          : `${(t.accelMs2 * 1000).toFixed(3)} mm/s²`;
    }
    if (this.teleEccEl && this.teleEccSubEl && this.teleEccCardEl) {
      if (body.spec.id === 'sun') {
        this.teleEccEl.textContent = '质心摆动';
        this.teleEccSubEl.textContent = '受木/土星牵引';
        this.teleEccCardEl.classList.remove('is-warning');
      } else {
        this.teleEccEl.textContent = t.eccentricity.toFixed(4);
        if (t.isEscaping) {
          this.teleEccSubEl.textContent = '双曲线逃逸!';
          this.teleEccCardEl.classList.add('is-warning');
        } else {
          this.teleEccSubEl.textContent = `a = ${t.semiMajorAxisAU.toFixed(3)} AU`;
          this.teleEccCardEl.classList.remove('is-warning');
        }
      }
    }
  }


  public update(diag: SystemDiagnostics, fps: number): void {
    const date = formatJulianDate(diag.julianDate);
    this.el('time-utc').textContent = date.isoDate;
    this.el('time-jd').textContent = date.jdText + '  ·  ' + (!this.isPlaying ? '已暂停' : this.timeDirection > 0 ? '正向' : '倒流');
    if (this.current === 'left') {
      this.el('diag-drift').textContent = diag.relativeEnergyDrift.toExponential(2);
      this.el('diag-energy').textContent = diag.totalEnergyJ.toExponential(2) + ' J';
      this.el('diag-bary').textContent = diag.barycenterOffsetSolarRadii.toFixed(2) + ' R☉';
      this.el('diag-fps').textContent = `${Math.round(fps)} FPS · ${diag.lastSubsteps} 步`;
    }
    if (this.current === 'ruler') this.updateRuler();
    const focus = this.physics.bodyMap.get(this.scene.focusedBodyId);
    if (this.current === 'right' && focus) {
      if (focus.spec.id !== this.lastInspectorBodyId) this.renderInspectorStatic(focus);
      this.updateLiveTelemetry(focus);
      if (focus.spec.id === 'sun') this.el('spec-mass').textContent = this.physics.solarMassMultiplier.toFixed(2) + ' M☉';
    }
  }
}
