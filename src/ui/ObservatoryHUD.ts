import {
  HALLEY_2061_JD,
  HALLEY_2061_JUMP_LEAD_DAYS,
  J2000_JD,
  dateToJulianDate,
  formatJulianDate,
} from '../physics/constants';
import { LaunchBodyConfig, SimulationBody, SolarSystemPhysics, SystemDiagnostics } from '../physics/integrator';
import { CameraMode, SolarSystemScene } from '../rendering/SolarSystemScene';
import { SCALE_MODE_META, ScaleMode } from '../rendering/scale';

export interface SpeedPreset {
  label: string;
  daysPerSec: number;
}

export const SPEED_PRESETS: SpeedPreset[] = [
  { label: '实时', daysPerSec: 1 / 86400 },
  { label: '1h/s', daysPerSec: 1 / 24 },
  { label: '1d/s', daysPerSec: 1 },
  { label: '12d/s', daysPerSec: 12 },
  { label: '60d/s', daysPerSec: 60 },
  { label: '1yr/s', daysPerSec: 365.25 },
];

const NAV_IDS = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
  'halley',
];

const CATEGORY_ZH: Record<string, string> = {
  star: 'G2V 恒星',
  planet: '大行星',
  dwarf: '矮行星',
  moon: '天然卫星',
  comet: '周期彗星',
  custom: '实验天体',
};

export class ObservatoryHUD {
  private root: HTMLElement;
  private physics: SolarSystemPhysics;
  private scene: SolarSystemScene;

  public isPlaying = true;
  public timeDirection: 1 | -1 = 1;
  public daysPerSec = 12; // Aesthetic default: 12 days/sec (Earth orbits in 30s, Mercury briskly in 7s!)

  private labOpen = true;
  private infoOpen = true;
  private cinematicMode = false;

  // Launch lab state (matches default 'comet' preset)
  private launchPreset: LaunchBodyConfig['preset'] = 'comet';
  private launchDist = 2.4;
  private launchSpeed = 0.85;
  private launchMassEarth = 1e-9;

  // Cached DOM references for smooth 20Hz live telemetry updates without rebuilding DOM
  private shellEl!: HTMLElement;
  private leftDrawerEl!: HTMLElement;
  private rightDrawerEl!: HTMLElement;
  private labToggleBtn!: HTMLButtonElement;
  private infoToggleBtn!: HTMLButtonElement;

  private utcEl!: HTMLElement;
  private jdEl!: HTMLElement;
  private playBtn!: HTMLButtonElement;
  private dirBtn!: HTMLButtonElement;
  private speedValEl!: HTMLElement;
  private speedChips: HTMLButtonElement[] = [];
  private navPills = new Map<string, HTMLButtonElement>();

  // Diagnostics refs
  private diagDriftEl!: HTMLElement;
  private diagEnergyEl!: HTMLElement;
  private diagBaryEl!: HTMLElement;
  private diagFpsEl!: HTMLElement;

  // Right inspector dynamic container
  private inspectorBodyEl!: HTMLElement;
  private lastInspectorBodyId = '';
  private teleSpeedEl: HTMLElement | null = null;
  private teleDistEl: HTMLElement | null = null;
  private teleDistSubEl: HTMLElement | null = null;
  private teleAccEl: HTMLElement | null = null;
  private teleEccEl: HTMLElement | null = null;
  private teleEccSubEl: HTMLElement | null = null;
  private teleEccCardEl: HTMLElement | null = null;

  constructor(root: HTMLElement, physics: SolarSystemPhysics, scene: SolarSystemScene) {
    this.root = root;
    this.physics = physics;
    this.scene = scene;

    // On narrow/mid viewports start drawers collapsed so 3D cosmos shines unobstructed
    if (window.innerWidth < 1120) {
      this.labOpen = false;
      this.infoOpen = false;
    }

    this.buildDOM();
    this.bindKeyboardShortcuts();
    this.selectBody('sun', false);

    window.addEventListener('resize', () => {
      if (window.innerWidth < 1020 && (this.labOpen && this.infoOpen)) {
        this.labOpen = false;
        this.leftDrawerEl.classList.toggle('is-collapsed', true);
        this.labToggleBtn.classList.toggle('is-active', false);
      }
    });
  }

  private buildDOM(): void {
    const navButtonsHTML = NAV_IDS.map((id) => {
      const b = this.physics.bodyMap.get(id);
      if (!b) return '';
      return `<button class="planet-pill" data-nav-id="${id}" type="button">
        <span class="planet-pill__dot" style="background:${b.spec.colorHex}"></span>
        <span>${b.spec.nameZh}</span>
      </button>`;
    }).join('');

    const speedChipsHTML = SPEED_PRESETS.map(
      (p, idx) =>
        `<button class="speed-chip ${p.daysPerSec === this.daysPerSec ? 'is-active' : ''}" data-speed-idx="${idx}" type="button">${p.label}</button>`
    ).join('');

    this.root.innerHTML = `
      <div class="hud-shell" id="hud-shell">
        <button class="cinematic-exit" id="btn-exit-cinematic" type="button">退出纯净观星 (H)</button>

        <!-- TOP BAR -->
        <header class="hud-top">
          <div class="brand-card glass-panel">
            <div class="brand-orb"></div>
            <div class="brand-title">
              <h1>HELIOS</h1>
              <span>太阳系真实物理模拟</span>
              <span class="brand-badge">Yoshida-4 · 1PN GR</span>
            </div>
          </div>

          <nav class="planet-nav glass-panel" aria-label="天体快捷导航">
            ${navButtonsHTML}
          </nav>

          <div class="top-actions glass-panel">
            <button class="icon-btn ${this.labOpen ? 'is-active' : ''}" id="btn-toggle-lab" type="button" title="物理实验台">物理实验室</button>
            <button class="icon-btn ${this.infoOpen ? 'is-active' : ''}" id="btn-toggle-info" type="button" title="天体实时遥测">天体遥测</button>
            <button class="icon-btn" id="btn-reset-view" type="button" title="重置全景视角 (R)">全景</button>
            <button class="icon-btn" id="btn-cinematic" type="button" title="隐藏界面纯净观星 (H)">纯净</button>
          </div>
        </header>

        <!-- LEFT DRAWER: PHYSICS LAB -->
        <aside class="hud-left glass-panel ${this.labOpen ? '' : 'is-collapsed'}" id="drawer-left">
          <div class="drawer-header">
            <span class="drawer-title">物理实验室</span>
            <span class="drawer-sub">N-BODY LAB</span>
          </div>
          <div class="drawer-body">
            <!-- Scale Mode -->
            <div class="section-block">
              <div class="section-label"><span>空间比例尺</span><span>SCALE</span></div>
              <div class="segmented" id="scale-segmented">
                <button type="button" data-scale="observatory" class="is-active">观星美学</button>
                <button type="button" data-scale="true_orbit">真实轨道</button>
                <button type="button" data-scale="true_size">真实尺寸</button>
              </div>
              <p class="section-hint" id="scale-desc">${SCALE_MODE_META.observatory.descZh}</p>
            </div>

            <!-- Physics & Visual Toggles -->
            <div class="section-block">
              <div class="section-label"><span>物理定律与观测图层</span><span>LAYERS</span></div>
              <div class="toggle-grid">
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">N 体相互引力摄动</span>
                    <span class="toggle-row__sub">行星间真实牛顿万有引力耦合</span>
                  </span>
                  <input type="checkbox" id="chk-mutual" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">广义相对论 1PN 修正</span>
                    <span class="toggle-row__sub">水星近日点 43″/世纪进动</span>
                  </span>
                  <input type="checkbox" id="chk-gr" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">星体云雾与粒子特效</span>
                    <span class="toggle-row__sub">日珥太阳风 · 极光 · 冰环粒子 · 火山羽流</span>
                  </span>
                  <input type="checkbox" id="chk-fx" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">3D 时空引力势阱</span>
                    <span class="toggle-row__sub">史瓦西漏斗 · 光子球 · 引力红移</span>
                  </span>
                  <input type="checkbox" id="chk-well" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">开普勒第二定律扫掠面积</span>
                    <span class="toggle-row__sub">等时间扫过相等轨道面积</span>
                  </span>
                  <input type="checkbox" id="chk-kepler" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">实时速度 / 引力矢量</span>
                    <span class="toggle-row__sub">青色速度 v · 琥珀引力加速度 a</span>
                  </span>
                  <input type="checkbox" id="chk-vectors" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">太阳系质心 (SSB) 标尺</span>
                    <span class="toggle-row__sub">观察木星将质心拉出太阳表面</span>
                  </span>
                  <input type="checkbox" id="chk-bary" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">小行星带 & 柯伊伯带</span>
                    <span class="toggle-row__sub">3900 颗开普勒角速度岩石冰体</span>
                  </span>
                  <input type="checkbox" id="chk-belts" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">黄道极坐标网格</span>
                    <span class="toggle-row__sub">AU 同心圆与春分点 0° 基准</span>
                  </span>
                  <input type="checkbox" id="chk-grid" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">参考轨道与 N 体轨迹尾迹</span>
                    <span class="toggle-row__sub">显示开普勒参考线及实迹</span>
                  </span>
                  <input type="checkbox" id="chk-orbits" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">星际天体标注</span>
                    <span class="toggle-row__sub">可点击标签平滑追踪天体</span>
                  </span>
                  <input type="checkbox" id="chk-labels" checked />
                  <span class="switch"></span>
                </label>
              </div>
            </div>

            <!-- Solar Mass Perturbation Slider -->
            <div class="section-block">
              <div class="section-label"><span>恒星质量扰动实验</span><span>M☉</span></div>
              <div class="range-field">
                <div class="range-header">
                  <span>太阳质量倍率</span>
                  <span class="range-value" id="val-solar-mass">1.00 M☉</span>
                </div>
                <input type="range" id="rng-solar-mass" min="0.20" max="2.50" step="0.02" value="1.00" />
              </div>
              <p class="section-hint">拖动改变太阳质量，所有行星轨道将依据牛顿引力实时变形或进入双曲线逃逸。</p>
            </div>

            <!-- Launch Custom Body -->
            <div class="section-block">
              <div class="section-label"><span>发射自定义天体</span><span>INJECT</span></div>
              <div class="segmented" id="launch-preset-seg">
                <button type="button" data-preset="asteroid">小行星</button>
                <button type="button" data-preset="comet" class="is-active">彗星</button>
                <button type="button" data-preset="rogue_planet">流浪行星</button>
              </div>
              <div class="range-field">
                <div class="range-header">
                  <span>初始日心距离</span>
                  <span class="range-value" id="val-launch-dist">2.40 AU</span>
                </div>
                <input type="range" id="rng-launch-dist" min="0.6" max="15.0" step="0.2" value="2.4" />
              </div>
              <div class="range-field">
                <div class="range-header">
                  <span>初速度系数 (相对圆轨 v₀)</span>
                  <span class="range-value" id="val-launch-speed">0.85× · 椭圆</span>
                </div>
                <input type="range" id="rng-launch-speed" min="0.45" max="1.55" step="0.02" value="0.85" />
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn--gold" id="btn-launch-body">✦ 发射入轨</button>
                <button type="button" class="btn" id="btn-clear-custom">清除实验体</button>
              </div>
            </div>

            <!-- Symplectic Conservation Monitor -->
            <div class="section-block">
              <div class="section-label"><span>辛积分守恒监视</span><span>TELEMETRY</span></div>
              <div class="diag-box">
                <div class="diag-row"><span>能量相对漂移 ΔE/|E₀|</span><span id="diag-drift">0.00e+0</span></div>
                <div class="diag-row"><span>系统总机械能 E</span><span id="diag-energy">—</span></div>
                <div class="diag-row"><span>质心偏离太阳中心</span><span id="diag-bary">—</span></div>
                <div class="diag-row"><span>渲染帧率 / 子步数</span><span id="diag-fps">60 FPS</span></div>
              </div>
              <p class="section-hint" style="font-size:10px; opacity:0.78;">
                星空底图：NASA/Goddard SVS 4851 (Gaia DR2/Tycho-2) · 亮星表：ESA Hipparcos (VizieR I/239, V≤6) · 哈雷 2061 星历：NASA/JPL Horizons (JPL#75/DE441)
              </p>
            </div>
          </div>
        </aside>

        <!-- RIGHT DRAWER: CELESTIAL INSPECTOR -->
        <aside class="hud-right glass-panel ${this.infoOpen ? '' : 'is-collapsed'}" id="drawer-right">
          <div class="drawer-header">
            <span class="drawer-title">天体实时遥测</span>
            <span class="drawer-sub">EPHEMERIS</span>
          </div>
          <div class="drawer-body" id="inspector-body"></div>
        </aside>

        <!-- BOTTOM FLOATING TIME CONSOLE -->
        <footer class="hud-bottom glass-panel">
          <div class="time-readout">
            <span class="time-readout__utc" id="time-utc">2026-12-08 20:39 UTC</span>
            <span class="time-readout__jd" id="time-jd">JD 2461383.00 · +12 d/s</span>
          </div>

          <div class="time-controls">
            <button class="transport-btn" id="btn-reverse" type="button" title="时间倒流（辛积分可逆）">↺</button>
            <button class="transport-btn transport-btn--play" id="btn-play" type="button" title="暂停 / 播放 (Space)">❚❚</button>
          </div>

          <div class="speed-cluster">
            <div class="speed-presets" id="speed-presets">
              ${speedChipsHTML}
            </div>
          </div>

          <div class="epoch-cluster">
            <button class="epoch-btn" id="btn-epoch-now" type="button" title="跳转到当前现实时间星历">此刻星历</button>
            <button class="epoch-btn" id="btn-epoch-j2000" type="button" title="跳转到 J2000.0 标准历元">J2000</button>
            <button class="epoch-btn" id="btn-epoch-halley" type="button" title="跳转到 2061 年哈雷彗星近日点回归">哈雷 2061</button>
          </div>
        </footer>
      </div>
    `;

    // Cache key elements
    this.shellEl = this.root.querySelector('#hud-shell')!;
    this.leftDrawerEl = this.root.querySelector('#drawer-left')!;
    this.rightDrawerEl = this.root.querySelector('#drawer-right')!;
    this.labToggleBtn = this.root.querySelector('#btn-toggle-lab')!;
    this.infoToggleBtn = this.root.querySelector('#btn-toggle-info')!;
    this.utcEl = this.root.querySelector('#time-utc')!;
    this.jdEl = this.root.querySelector('#time-jd')!;
    this.playBtn = this.root.querySelector('#btn-play')!;
    this.dirBtn = this.root.querySelector('#btn-reverse')!;
    this.speedValEl = this.root.querySelector('#time-jd')!;
    this.diagDriftEl = this.root.querySelector('#diag-drift')!;
    this.diagEnergyEl = this.root.querySelector('#diag-energy')!;
    this.diagBaryEl = this.root.querySelector('#diag-bary')!;
    this.diagFpsEl = this.root.querySelector('#diag-fps')!;
    this.inspectorBodyEl = this.root.querySelector('#inspector-body')!;

    this.root.querySelectorAll<HTMLButtonElement>('[data-nav-id]').forEach((btn) => {
      const id = btn.dataset.navId!;
      this.navPills.set(id, btn);
      btn.addEventListener('click', () => {
        this.scene.focusBody(id);
        this.selectBody(id, false);
      });
    });

    this.speedChips = Array.from(this.root.querySelectorAll<HTMLButtonElement>('[data-speed-idx]'));
    this.speedChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const idx = Number(chip.dataset.speedIdx);
        const preset = SPEED_PRESETS[idx];
        if (!preset) return;
        this.daysPerSec = preset.daysPerSec;
        this.isPlaying = true;
        this.syncTransportUI();
      });
    });

    this.bindControls();
  }

  private bindControls(): void {
    this.labToggleBtn.addEventListener('click', () => {
      this.labOpen = !this.labOpen;
      this.leftDrawerEl.classList.toggle('is-collapsed', !this.labOpen);
      this.labToggleBtn.classList.toggle('is-active', this.labOpen);
    });

    this.infoToggleBtn.addEventListener('click', () => {
      this.infoOpen = !this.infoOpen;
      this.rightDrawerEl.classList.toggle('is-collapsed', !this.infoOpen);
      this.infoToggleBtn.classList.toggle('is-active', this.infoOpen);
    });

    this.root.querySelector('#btn-reset-view')!.addEventListener('click', () => {
      this.scene.resetOverview();
      this.selectBody('sun', false);
    });

    const toggleCinematic = () => {
      this.cinematicMode = !this.cinematicMode;
      this.shellEl.classList.toggle('is-cinematic', this.cinematicMode);
      this.scene.options.showLabels = !this.cinematicMode && (this.root.querySelector('#chk-labels') as HTMLInputElement).checked;
    };
    this.root.querySelector('#btn-cinematic')!.addEventListener('click', toggleCinematic);
    this.root.querySelector('#btn-exit-cinematic')!.addEventListener('click', toggleCinematic);

    // Scale mode segmented control
    const scaleDescEl = this.root.querySelector('#scale-desc')!;
    const scaleBtns = this.root.querySelectorAll<HTMLButtonElement>('#scale-segmented button');
    scaleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.scale as ScaleMode;
        scaleBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        scaleDescEl.textContent = SCALE_MODE_META[mode].descZh;
        this.scene.setScaleMode(mode);
      });
    });

    // Physics & visual checkboxes
    const bindChk = (id: string, cb: (checked: boolean) => void) => {
      const el = this.root.querySelector<HTMLInputElement>(`#${id}`)!;
      el.addEventListener('change', () => cb(el.checked));
    };

    bindChk('chk-mutual', (v) => (this.physics.enableMutualGravity = v));
    bindChk('chk-gr', (v) => (this.physics.enableGeneralRelativity = v));
    bindChk('chk-fx', (v) => (this.scene.options.showEffects = v));
    bindChk('chk-well', (v) => (this.scene.options.showGravityWell = v));
    bindChk('chk-kepler', (v) => {
      this.scene.options.showKeplerArea = v;
      if (v && this.scene.focusedBodyId === 'sun') {
        // Auto-select Mercury (e=0.206) so equal-area wedges are dramatically visible!
        this.scene.focusBody('mercury');
        this.selectBody('mercury', false);
      }
    });
    bindChk('chk-vectors', (v) => (this.scene.options.showVectors = v));
    bindChk('chk-bary', (v) => (this.scene.options.showBarycenter = v));
    bindChk('chk-belts', (v) => (this.scene.options.showBelts = v));
    bindChk('chk-grid', (v) => (this.scene.options.showEclipticGrid = v));
    bindChk('chk-orbits', (v) => {
      this.scene.options.showOrbits = v;
      this.scene.options.showTrails = v;
    });
    bindChk('chk-labels', (v) => (this.scene.options.showLabels = v));

    // Solar mass slider
    const rngMass = this.root.querySelector<HTMLInputElement>('#rng-solar-mass')!;
    const valMass = this.root.querySelector('#val-solar-mass')!;
    rngMass.addEventListener('input', () => {
      const m = parseFloat(rngMass.value);
      valMass.textContent = `${m.toFixed(2)} M☉`;
      this.physics.setSolarMassMultiplier(m);
    });

    // Launch custom body controls
    const presetBtns = this.root.querySelectorAll<HTMLButtonElement>('#launch-preset-seg button');
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.launchPreset = btn.dataset.preset as LaunchBodyConfig['preset'];
        presetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        this.launchMassEarth =
          this.launchPreset === 'rogue_planet' ? 320 : this.launchPreset === 'comet' ? 1e-9 : 1e-6;
      });
    });

    const rngDist = this.root.querySelector<HTMLInputElement>('#rng-launch-dist')!;
    const valDist = this.root.querySelector('#val-launch-dist')!;
    rngDist.addEventListener('input', () => {
      this.launchDist = parseFloat(rngDist.value);
      valDist.textContent = `${this.launchDist.toFixed(2)} AU`;
    });

    const rngSpeed = this.root.querySelector<HTMLInputElement>('#rng-launch-speed')!;
    const valSpeed = this.root.querySelector('#val-launch-speed')!;
    rngSpeed.addEventListener('input', () => {
      this.launchSpeed = parseFloat(rngSpeed.value);
      const orbitType =
        this.launchSpeed >= 1.414 ? '逃逸双曲线' : Math.abs(this.launchSpeed - 1.0) < 0.06 ? '近圆轨道' : '椭圆轨道';
      valSpeed.textContent = `${this.launchSpeed.toFixed(2)}× · ${orbitType}`;
    });

    this.root.querySelector('#btn-launch-body')!.addEventListener('click', () => {
      const created = this.physics.launchCustomBody({
        preset: this.launchPreset,
        distanceAU: this.launchDist,
        angleDeg: Math.random() * 360,
        inclinationDeg: this.launchPreset === 'comet' ? 22 : (Math.random() - 0.5) * 10,
        speedFactor: this.launchSpeed,
        massEarth: this.launchMassEarth,
      });
      this.scene.syncBodiesWithPhysics();
      this.scene.focusBody(created.spec.id);
      this.selectBody(created.spec.id, true);
    });

    this.root.querySelector('#btn-clear-custom')!.addEventListener('click', () => {
      const wasCustom = this.scene.focusedBodyId.startsWith('custom_');
      this.physics.clearCustomBodies();
      this.scene.syncBodiesWithPhysics();
      if (wasCustom) {
        this.scene.focusBody('sun');
        this.selectBody('sun', false);
      }
    });

    // Transport controls
    this.playBtn.addEventListener('click', () => {
      this.isPlaying = !this.isPlaying;
      this.syncTransportUI();
    });

    this.dirBtn.addEventListener('click', () => {
      this.timeDirection = this.timeDirection === 1 ? -1 : 1;
      this.syncTransportUI();
    });

    // Epoch jumps
    const resetEpoch = (jd: number, focusId?: string) => {
      this.physics.reset(jd);
      rngMass.value = '1.00';
      valMass.textContent = '1.00 M☉';
      this.scene.syncBodiesWithPhysics();
      this.scene.refreshEpochOrbits();
      if (focusId) {
        this.scene.focusBody(focusId);
        this.selectBody(focusId, false);
      } else {
        this.selectBody(this.scene.focusedBodyId, false);
      }
    };

    this.root.querySelector('#btn-epoch-now')!.addEventListener('click', () => {
      resetEpoch(dateToJulianDate(new Date()));
    });
    this.root.querySelector('#btn-epoch-j2000')!.addEventListener('click', () => {
      resetEpoch(J2000_JD);
    });
    this.root.querySelector('#btn-epoch-halley')!.addEventListener('click', () => {
      // Jump 35 days before NASA/JPL Horizons 2061-07-28 17:17 TDB perihelion (Tp = JD 2474034.220125)
      resetEpoch(HALLEY_2061_JD - HALLEY_2061_JUMP_LEAD_DAYS, 'halley');
      this.timeDirection = 1;
      this.daysPerSec = 12;
      this.isPlaying = true;
      this.syncTransportUI();
    });

    this.syncTransportUI();
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.isPlaying = !this.isPlaying;
        this.syncTransportUI();
      } else if (e.key === 'h' || e.key === 'H') {
        this.cinematicMode = !this.cinematicMode;
        this.shellEl.classList.toggle('is-cinematic', this.cinematicMode);
      } else if (e.key === 'r' || e.key === 'R') {
        this.scene.resetOverview();
        this.selectBody('sun', false);
      } else if (e.key >= '0' && e.key <= '9') {
        const idx = Number(e.key);
        const id = NAV_IDS[idx];
        if (id) {
          this.scene.focusBody(id);
          this.selectBody(id, false);
        }
      } else if (e.key === 'c' || e.key === 'C') {
        this.scene.focusBody('halley');
        this.selectBody('halley', false);
      }
    });
  }

  private syncTransportUI(): void {
    this.playBtn.textContent = this.isPlaying ? '❚❚' : '▶';
    this.dirBtn.textContent = this.timeDirection === 1 ? '↺' : '↻';
    this.dirBtn.style.borderColor =
      this.timeDirection === -1 ? 'rgba(103, 214, 255, 0.55)' : 'rgba(255, 255, 255, 0.12)';
    this.speedChips.forEach((chip, idx) => {
      chip.classList.toggle('is-active', Math.abs(SPEED_PRESETS[idx].daysPerSec - this.daysPerSec) < 1e-6);
    });
  }

  public selectBody(bodyId: string, openDrawerIfHidden = true): void {
    const body = this.physics.bodyMap.get(bodyId);
    if (!body) return;

    this.navPills.forEach((pill, id) => {
      pill.classList.toggle('is-active', id === bodyId);
    });

    if (openDrawerIfHidden && !this.infoOpen && window.innerWidth >= 860) {
      this.infoOpen = true;
      this.rightDrawerEl.classList.remove('is-collapsed');
      this.infoToggleBtn.classList.add('is-active');
    }

    this.renderInspectorStatic(body);
    this.updateLiveTelemetry(body);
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
        <div class="body-symbol" style="color:${s.colorHex}; border-color:${s.colorHex}44">${s.symbol}</div>
        <div class="body-hero__titles">
          <h2>${s.nameZh}</h2>
          <div class="body-hero__meta">
            <span>${s.name}</span>
            <span class="cat-tag">${CATEGORY_ZH[s.category] ?? s.category}</span>
          </div>
        </div>
      </div>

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
          <span class="tele-card__sub">Vis-Viva 瞬时解</span>
        </div>
        <div class="tele-card">
          <span class="tele-card__label">${s.category === 'moon' ? '距母星中心' : s.id === 'sun' ? '距太阳系质心' : '瞬时日心距 r'}</span>
          <span class="tele-card__val" id="tele-dist">—</span>
          <span class="tele-card__sub" id="tele-dist-sub">—</span>
        </div>
        <div class="tele-card">
          <span class="tele-card__label">实时引力加速度</span>
          <span class="tele-card__val" id="tele-acc">—</span>
          <span class="tele-card__sub">N 体净加速度</span>
        </div>
        <div class="tele-card" id="tele-ecc-card">
          <span class="tele-card__label">瞬时偏心率 e</span>
          <span class="tele-card__val" id="tele-ecc">—</span>
          <span class="tele-card__sub" id="tele-ecc-sub">—</span>
        </div>
      </div>

      ${relationHTML}

      <div class="spec-list">
        <div class="spec-row"><span>物理质量</span><span>${massStr}</span></div>
        <div class="spec-row"><span>平均半径</span><span>${s.radiusKm.toLocaleString('en-US')} km</span></div>
        <div class="spec-row"><span>自转轴倾角</span><span>${s.obliquityDeg.toFixed(2)}°</span></div>
        <div class="spec-row"><span>恒星自转周期</span><span>${rotStr}</span></div>
        <div class="spec-row"><span>公转周期</span><span>${periodStr}</span></div>
        <div class="spec-row"><span>表面重力 / 逃逸速度</span><span>${s.surfaceGravityMs2.toFixed(2)} m/s² · ${s.escapeVelocityKms.toFixed(2)} km/s</span></div>
        <div class="spec-row"><span>平均有效温度</span><span>${s.meanTempK} K (${s.meanTempK - 273} °C)</span></div>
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
      });
    });

    // Bind moon / parent jump chips
    this.inspectorBodyEl.querySelectorAll<HTMLButtonElement>('[data-jump-body]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.jumpBody!;
        this.scene.focusBody(id);
        this.selectBody(id, false);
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
    const dateFmt = formatJulianDate(diag.julianDate);
    this.utcEl.textContent = dateFmt.isoDate;

    const sign = this.timeDirection > 0 ? '+' : '-';
    const speedLabel = !this.isPlaying
      ? '已暂停'
      : this.daysPerSec < 0.001
        ? `${sign}1× 实时`
        : this.daysPerSec < 1
          ? `${sign}${(this.daysPerSec * 24).toFixed(0)} 小时/秒`
          : this.daysPerSec >= 365
            ? `${sign}${(this.daysPerSec / 365.25).toFixed(1)} 年/秒`
            : `${sign}${this.daysPerSec.toFixed(0)} 天/秒`;

    this.jdEl.textContent = `${dateFmt.jdText} · ${speedLabel}`;

    // Update conservation monitor
    this.diagDriftEl.textContent = diag.relativeEnergyDrift.toExponential(2);
    this.diagEnergyEl.textContent = `${diag.totalEnergyJ.toExponential(2)} J`;
    this.diagBaryEl.textContent = `${diag.barycenterOffsetSolarRadii.toFixed(2)} R☉`;
    this.diagFpsEl.textContent = `${Math.round(fps)} FPS · ${diag.lastSubsteps} sub`;

    // Update live right-drawer telemetry for focused body
    const focusBody = this.physics.bodyMap.get(this.scene.focusedBodyId);
    if (focusBody) {
      if (focusBody.spec.id !== this.lastInspectorBodyId) {
        this.renderInspectorStatic(focusBody);
      }
      this.updateLiveTelemetry(focusBody);
    }
  }
}
