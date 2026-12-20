import { challengeConfig, CometTrial, predictLaunch } from '../physics/experiment';
import type { LaunchBodyConfig, SolarSystemPhysics } from '../physics/integrator';
import type { SolarSystemScene } from '../rendering/SolarSystemScene';
import type { Vec3 } from '../physics/ephemeris';
import { icon } from './icons';

export class ExperimentLab {
  private page = 'launch';
  private preset: LaunchBodyConfig['preset'] = 'comet';
  private previous: Vec3[] = [];
  private trial?: CometTrial;
  private lastScore = '';
  private best = Infinity;
  private lastSpeed?: number;
  private bestSpeed?: number;

  constructor(
    private root: HTMLElement, private physics: SolarSystemPhysics, private scene: SolarSystemScene,
    private navigate: (id: string) => void, private overview: () => void,
    private syncSelection: () => void,
  ) {
    this.nodes('[data-tab]').forEach(b => b.onclick = () => {
      this.page = b.dataset.tab!;
      this.open();
      this.syncSelection();
    });
    this.nodes('[data-preset]').forEach(b => b.onclick = () => {
      this.preset = b.dataset.preset as LaunchBodyConfig['preset'];
      this.nodes('[data-preset]').forEach(el => el.classList.toggle('is-active', el === b));
      this.preview();
    });
    for (const id of ['launch-dist', 'launch-speed', 'angle', 'challenge']) {
      this.input('rng-' + id).oninput = () => this.preview();
    }
    const mass = this.input('rng-solar-mass');
    const setMass = () => {
      physics.setSolarMassMultiplier(mass.valueAsNumber);
      this.el('val-solar-mass').textContent = mass.valueAsNumber.toFixed(2) + ' M☉';
    };
    mass.oninput = setMass;
    this.el('btn-normal-mass').onclick = () => { mass.value = '1'; setMass(); };
    this.input('chk-mutual').onchange = e => physics.setForces((e.target as HTMLInputElement).checked, physics.enableGeneralRelativity);
    this.input('chk-gr').onchange = e => physics.setForces(physics.enableMutualGravity, (e.target as HTMLInputElement).checked);
    this.el('btn-launch-body').onclick = () => {
      const b = physics.launchCustomBody(this.config());
      scene.syncBodiesWithPhysics();
      this.navigate(b.spec.id);
    };
    this.el('btn-clear-custom').onclick = () => {
      const wasCustom = scene.focusedBodyId.startsWith('custom_');
      physics.clearCustomBodies();
      scene.syncBodiesWithPhysics();
      this.listCustom();
      if (wasCustom) this.overview();
    };
    this.el('btn-challenge').onclick = () => this.launchTrial();
    const restore = (speed?: number) => {
      if (speed === undefined) return;
      this.input('rng-challenge').valueAsNumber = speed;
      this.preview();
      this.el('challenge-factor').scrollIntoView({ block: 'nearest' });
    };
    this.el('trial-last-speed').onclick = () => restore(this.lastSpeed);
    this.el('trial-best-speed').onclick = () => restore(this.bestSpeed);
    for (const direction of ['minus', 'plus']) {
      this.el('trial-' + direction).onclick = () => {
        const range = this.input('rng-challenge');
        if (direction === 'minus') range.stepDown();
        else range.stepUp();
        this.preview();
      };
    }
    try {
      const stored = parseFloat(localStorage.getItem('helios.bestPerihelionError') ?? '');
      if (Number.isFinite(stored) && stored >= 0) this.best = stored;
      const speed = parseFloat(localStorage.getItem('helios.bestPerihelionSpeed') ?? '');
      if (Number.isFinite(this.best) && speed >= 0.55 && speed <= 0.95) this.bestSpeed = speed;
    } catch { /* Storage is optional in private browsing. */ }
    this.showBest();
  }

  private nodes(q: string): HTMLButtonElement[] {
    return Array.from(this.root.querySelectorAll<HTMLButtonElement>(q));
  }
  private el(id: string): HTMLElement { return this.root.querySelector('#' + id)!; }
  private input(id: string): HTMLInputElement { return this.el(id) as HTMLInputElement; }

  public reset(): void {
    this.input('rng-solar-mass').value = '1';
    this.el('val-solar-mass').textContent = '1.00 M☉';
    this.previous = [];
    this.lastScore = '';
    this.lastSpeed = undefined;
    this.showBest();
    this.leave();
  }

  public open(): void {
    this.leave();
    this.nodes('[data-tab]').forEach(b => {
      b.classList.toggle('is-active', this.page === b.dataset.tab);
      b.setAttribute('aria-pressed', String(this.page === b.dataset.tab));
    });
    this.nodes('[data-page]').forEach(el => el.hidden = el.dataset.page !== this.page);
    this.listCustom();
    if (this.page === 'physics') return;
    this.scene.viewExperiment();
    this.preview();
  }

  public leave(): void {
    this.scene.overlays.experiment.visible = false;
    this.trial = undefined;
    this.trialControls(false);
  }

  private config(): LaunchBodyConfig {
    return {
      preset: this.preset,
      distanceAU: this.input('rng-launch-dist').valueAsNumber,
      angleDeg: this.input('rng-angle').valueAsNumber,
      inclinationDeg: this.preset === 'comet' ? 22 : 3,
      speedFactor: this.input('rng-launch-speed').valueAsNumber,
      massEarth: this.preset === 'rogue_planet' ? 320 : this.preset === 'comet' ? 1e-9 : 1e-6,
    };
  }

  private preview(): void {
    const challenge = this.page === 'challenge';
    const cfg = challenge ? challengeConfig(this.input('rng-challenge').valueAsNumber) : this.config();
    const pred = predictLaunch(cfg, challenge ? 1 : this.physics.solarMassMultiplier);
    this.scene.overlays.predict(pred.points, this.scene.options.scaleMode, challenge ? this.previous : []);
    if (challenge) {
      this.el('challenge-factor').textContent = cfg.speedFactor.toFixed(4) + '×';
      this.el('challenge-forecast').textContent = `当前预测 · ${pred.perihelion.toFixed(4)} AU，约 ${Math.round(pred.halfPeriod)} 天后到达。`;
      this.el('challenge-result').textContent = this.lastScore;
      this.el('btn-challenge').innerHTML = icon('target') + (this.lastScore ? '再试一次' : '开始试飞');
    } else {
      this.el('val-launch-dist').textContent = cfg.distanceAU.toFixed(2) + ' AU';
      this.el('val-angle').textContent = cfg.angleDeg + '°';
      const type = !pred.bound ? '逃逸' : Math.abs(cfg.speedFactor - 1) < 0.03 ? '近圆' : '椭圆';
      this.el('val-launch-speed').textContent = cfg.speedFactor.toFixed(2) + '× · ' + type;
      this.el('prediction').textContent = `虚线为二体预测。发射速度 ${pred.speed.toFixed(2)} km/s，${pred.bound ? '预计近日距 ' + pred.perihelion.toFixed(2) + ' AU' : '达到逃逸速度'}。`;
    }
  }

  private listCustom(): void {
    const custom = this.physics.bodies.filter(b => b.spec.id.startsWith('custom_'));
    const list = this.el('custom-bodies');
    list.replaceChildren();
    for (const b of custom) {
      const btn = document.createElement('button');
      btn.className = 'moon-chip';
      btn.textContent = b.spec.nameZh;
      btn.onclick = () => this.navigate(b.spec.id);
      list.append(btn);
    }
    this.input('btn-clear-custom').disabled = !custom.length;
  }

  private launchTrial(): void {
    this.preview();
    this.trial = new CometTrial(this.physics.julianDate, this.input('rng-challenge').valueAsNumber);
    this.trialControls(true);
    this.el('challenge-result').textContent = '';
  }

  private trialControls(disabled: boolean): void {
    for (const id of ['rng-challenge', 'btn-challenge', 'trial-minus', 'trial-plus', 'trial-last-speed', 'trial-best-speed']) {
      this.input(id).disabled = disabled;
    }
  }

  private showBest(): void {
    this.el('trial-best').textContent = Number.isFinite(this.best) ? '最佳绝对偏差　' + this.best.toFixed(5) + ' AU' : '';
    for (const [key, factor] of [['last', this.lastSpeed], ['best', this.bestSpeed]] as const) {
      const button = this.el('trial-' + key + '-speed');
      button.hidden = factor === undefined;
      if (factor !== undefined) button.textContent = (key === 'best' ? '最佳 ' : '上轮 ') + factor.toFixed(4) + '×';
    }
  }

  public advance(seconds: number): void {
    const trial = this.trial;
    if (!trial || trial.done) return;
    trial.advance(seconds);
    this.scene.overlays.track(trial.points, this.scene.options.scaleMode);
    this.el('btn-challenge').textContent = `第 ${Math.floor(trial.days)} 天　·　${trial.distance.toFixed(3)} AU`;
    if (!trial.done) return;
    const error = trial.closest - 1;
    const result = Math.abs(error) <= 0.001 ? '精准命中' : Math.abs(error) <= 0.02 ? '命中目标' : error > 0 ? '过远，试着减速' : '过近，试着加速';
    this.lastScore = `上次试飞 · ${trial.factor.toFixed(4)}× · ${result}\n实测 ${trial.closest.toFixed(5)} AU，偏差 ${error > 0 ? '+' : ''}${error.toFixed(5)} AU`;
    this.el('challenge-result').textContent = this.lastScore;
    this.lastSpeed = trial.factor;
    if (Math.abs(error) < this.best) {
      this.best = Math.abs(error);
      this.bestSpeed = trial.factor;
      try {
        localStorage.setItem('helios.bestPerihelionError', String(this.best));
        localStorage.setItem('helios.bestPerihelionSpeed', String(this.bestSpeed));
      } catch { /* session only */ }
    }
    this.showBest();
    this.previous = trial.points;
    this.trialControls(false);
    this.el('btn-challenge').innerHTML = icon('target') + '再试一次';
    this.el('btn-challenge').scrollIntoView({ block: 'nearest' });
  }
}
