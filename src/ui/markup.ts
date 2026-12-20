import type { SolarSystemPhysics } from '../physics/integrator';
import { SCALE_MODE_META } from '../rendering/scale';
import { icon, tool, type Icon } from './icons';

export const NAV_IDS = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'halley'];

export const SPEED_PRESETS = [
  { label: '实时', daysPerSec: 1 / 86400 },
  { label: '1 小时 / 秒', daysPerSec: 1 / 24 },
  { label: '1 天 / 秒', daysPerSec: 1 },
  { label: '12 天 / 秒', daysPerSec: 12 },
  { label: '60 天 / 秒', daysPerSec: 60 },
  { label: '1 年 / 秒', daysPerSec: 365.25 },
];

export const TOUR = [
  ['sun', '光球之上', '看亮斑之间的太阳黑子。转到太阳边缘，寻找从表面升起的日珥。'],
  ['earth', '蓝色晨昏线', '沿着白昼与黑夜的分界线转动地球，城市灯火会在云层下显现。'],
  ['moon', '月海与高地', '深色的月海是古老的玄武岩平原。拖动视角，看看月球背面有什么不同。'],
  ['mars', '红色荒原', '从极地的白色冰盖向赤道移动，寻找暗红色平原上的巨大峡谷。'],
  ['jupiter', '风暴之眼', '顺着木星赤道两侧的云带，寻找南半球的大红斑。'],
  ['europa', '冰封海洋', '木卫二表面的深色裂纹纵横交错。冰壳下可能藏着液态海洋。'],
  ['saturn', '穿过环缝', '倾斜视角，观察土星落在光环上的影子和环带之间的卡西尼缝。'],
  ['titan', '橙色薄雾', '从土卫六回望土星。浓厚的含氮大气让这颗卫星呈现朦胧的橙色。'],
  ['uranus', '横卧的冰巨星', '天王星的自转轴几乎躺在轨道面上。观察细环的方向，就能看清这种倾斜。'],
  ['neptune', '蓝色边界', '从海王星回望，太阳只是一颗格外明亮的星。试试切换到真实轨道比例。'],
];

function tab(id: string, glyph: Icon, title: string, active = false): string {
  return `<button type="button" id="${id}" class="mode" aria-pressed="${active}">${icon(glyph)}${title}</button>`;
}

function toggle(id: string, name: string, checked: boolean, sub = ''): string {
  return `<label class="toggle-row"><span>${name}${sub ? `<small>${sub}</small>` : ''}</span>
    <input type="checkbox" id="chk-${id}" ${checked ? 'checked' : ''}/><i class="switch"></i></label>`;
}

function panel(id: string, name: string, eyebrow: string, content: string): string {
  return `<aside id="${id}" class="drawer" aria-labelledby="${id}-title" hidden>
    <header class="drawer-header"><div><small class="kicker">${eyebrow}</small><h2 id="${id}-title">${name}</h2></div>
    ${tool('close-' + id, 'close', '关闭' + name, 'close')}</header>
    <div class="drawer-body">${content}</div></aside>`;
}

const lab = `
  <div class="segmented tabs" id="lab-tabs">
    <button data-tab="launch" class="is-active">发射天体</button>
    <button data-tab="challenge">1 AU 挑战</button>
    <button data-tab="physics">物理参数</button>
  </div>
  <section data-page="launch">
    <h3>选择实验天体</h3>
    <div class="segmented" id="launch-preset-seg">
      <button data-preset="asteroid">小行星</button>
      <button data-preset="comet" class="is-active">彗星</button>
      <button data-preset="rogue_planet">流浪行星</button>
    </div>
    <div class="range-field"><label for="rng-launch-dist">初始日心距</label><output id="val-launch-dist">2.40 AU</output>
      <input type="range" id="rng-launch-dist" min="0.6" max="15" step="0.2" value="2.4"/></div>
    <div class="range-field"><label for="rng-launch-speed">初速 / 圆轨道速度</label><output id="val-launch-speed"></output>
      <input type="range" id="rng-launch-speed" min="0.45" max="1.55" step="0.01" value="0.85"/></div>
    <div class="range-field"><label for="rng-angle">发射方位</label><output id="val-angle">30°</output>
      <input type="range" id="rng-angle" min="0" max="355" step="5" value="30"/></div>
    <p class="hint" id="prediction"></p>
    <button id="btn-launch-body" class="primary">${icon('launch')}发射入轨</button>
    <div id="custom-bodies" class="moon-chips"></div>
    <button id="btn-clear-custom" class="secondary" disabled>清除实验天体</button>
  </section>
  <section data-page="challenge" hidden>
    <h3>擦过地球轨道</h3>
    <p>从 2.40 AU 处发射彗星，调整切向初速，让第一次近日距落在 <b>0.98 – 1.02 AU</b>。</p>
    <div class="range-field"><label for="rng-challenge">初速 / 圆轨道速度</label><output id="challenge-factor"></output>
      <div class="fine-control">
        ${tool('trial-minus', 'minus', '初速减少 0.0001 倍')}
        <input type="range" id="rng-challenge" min="0.55" max="0.95" value="0.85" step="0.0001"/>
        ${tool('trial-plus', 'plus', '初速增加 0.0001 倍')}
      </div></div>
    <p id="challenge-forecast"></p>
    <div class="challenge-output" id="challenge-result" role="status"></div>
    <button id="btn-challenge" class="primary">${icon('target')}开始试飞</button>
    <div id="trial-best" class="hint"></div>
    <div class="trial-recall">
      <button type="button" id="trial-last-speed" class="secondary" hidden>用上轮初速</button>
      <button type="button" id="trial-best-speed" class="secondary" hidden>用最佳初速</button>
    </div>
    <p class="hint">金色虚线为二体预测，青色实线记录试飞，紫色虚线为上次轨迹。试飞使用独立的 N 体模拟。左右按钮可微调 0.0001 倍，试试把偏差降至 0.001 AU 以内。</p>
  </section>
  <section data-page="physics" hidden>
    <div class="range-field"><label for="rng-solar-mass">太阳质量</label><output id="val-solar-mass">1.00 M☉</output>
      <input type="range" id="rng-solar-mass" min="0.20" max="2.50" step="0.02" value="1"/></div>
    <button id="btn-normal-mass" class="secondary">恢复太阳质量</button>
    <p class="hint">质量变化会改变轨道。恢复质量后，行星仍保留当前的位置和速度。</p>
    ${toggle('mutual', '天体间相互引力', true, '行星间的牛顿引力摄动')}
    ${toggle('gr', '广义相对论修正', true, '太阳引力场的一阶后牛顿项')}
    ${toggle('kepler', '开普勒等面积扫掠', false, '显示等时间间隔内扫过的扇区')}
    ${toggle('vectors', '速度与加速度矢量', false, '青色表示速度，琥珀色表示加速度')}
    ${toggle('bary', '太阳系质心标尺', false)}
    <h3>积分监测</h3>
    <div class="spec-list">
      <div class="spec-row"><span>相对能量漂移</span><span id="diag-drift">—</span></div>
      <div class="spec-row"><span>总机械能</span><span id="diag-energy">—</span></div>
      <div class="spec-row"><span>质心距太阳中心</span><span id="diag-bary">—</span></div>
      <div class="spec-row"><span>帧率与积分子步</span><span id="diag-fps">—</span></div>
    </div>
  </section>`;

const layers = `
  <div class="segmented" id="scale-segmented">
    <button data-scale="observatory" class="is-active">观星比例</button>
    <button data-scale="true_orbit">真实轨道</button>
    <button data-scale="true_size">真实尺寸</button>
  </div>
  <p class="hint" id="scale-desc">${SCALE_MODE_META.observatory.descZh}</p>
  ${toggle('labels', '天体标注', true)}
  ${toggle('orbits', '参考轨道与运行轨迹', true)}
  ${toggle('belts', '小行星带与柯伊伯带', true)}
  ${toggle('grid', '黄道坐标网格', false)}
  ${toggle('fx', '云层与粒子特效', true)}
  ${toggle('well', '引力势井', false)}
  <div class="range-field"><label for="rng-sky">银河亮度</label><output id="val-sky">100%</output>
    <input type="range" id="rng-sky" min="0" max="190" value="100" step="5"/></div>
  <div class="range-field"><label for="rng-well">势井深度</label><output id="val-well">1.00×</output>
    <input type="range" id="rng-well" min="0.35" max="1.75" value="1" step=".05"/></div>
  <h3>渲染画质</h3>
  <div class="segmented" id="detail-options">
    <button data-detail="auto" class="is-active">自动</button>
    <button data-detail="high">清晰</button>
    <button data-detail="eco">流畅</button>
  </div>
  <p class="hint">自动模式会根据帧率调整画面分辨率和小行星数量。</p>
  <button class="secondary" id="btn-reset-layers">恢复默认图层</button>`;

const time = `
  <h3>模拟速度</h3>
  <div id="speed-presets" class="speed-presets">
    ${SPEED_PRESETS.map((p, i) => `<button data-speed-idx="${i}">${p.label}</button>`).join('')}
  </div>
  <div class="step-group">
    <button data-step="-1">− 1 天</button><button data-step="1">+ 1 天</button>
    <button id="btn-step-direction">反向运行</button>
  </div>
  <h3>时间跳转</h3>
  <div class="epoch-cluster">
    <button id="btn-epoch-now">此刻星历</button>
    <button id="btn-epoch-j2000">J2000</button>
    <button id="btn-epoch-halley">哈雷 2061</button>
  </div>
  <form id="date-form"><label for="epoch-date">指定日期 · UTC 00:00</label>
    <div><input type="date" min="1800-01-01" max="2200-12-31" id="epoch-date" required/><button class="primary">前往</button></div>
  </form>
  <p class="hint">时间跳转会重建星历，清空实验天体并恢复太阳质量。哈雷预设从 2061 年近日点前 35 天开始。</p>`;

const help = `
  <p>拖动星空环绕目标，滚轮或双指捏合缩放。点击星体、名称或导航缩略图即可飞近。</p>
  <p>飞近土星或天王星，打开「环带探测」。点按光环或拖动剖面图，看看冰粒绕行一圈需要多久。</p>
  <p class="hint">近观行星和卫星时，时间自动减速至每秒 1 小时。手动选择速度后，切换天体会保留该速度。</p>
  <div class="spec-list keys">
    ${[['播放或暂停', '空格'], ['太阳至冥王星', '0 – 9'], ['哈雷彗星', 'C'], ['回到全景', 'R'], ['巡游换站', '← / →'], ['纯净观星', 'H'], ['保存照片', 'P'], ['操作指南', '?'], ['关闭面板或退出巡游', 'Esc']].map(([label, key]) => `<div class="spec-row"><span>${label}</span><kbd>${key}</kbd></div>`).join('')}
  </div>
  <button id="btn-replay" class="secondary">${icon('play')}重播开场</button>
  <h3>关于模拟</h3>
  <p class="hint">四阶 Yoshida 积分器模拟太阳与主要天体的运动，卫星按局部开普勒轨道计算。星历为近似值，不能用于航天导航。声音是合成配乐。势井按视觉比例压缩距离和质量，颜色与深度表示相对强弱。</p>
  <h3>观测素材</h3>
  <p class="hint">银河 · NASA / Goddard SVS 4851，Ernie Wright<br>亮星 · ESA Hipparcos<br>
    行星与月球 · <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a>（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>，实时着色）<br>
    木星卫星 · USGS / JPL / Caltech，经 NASA 发布<br>
    冥王星 · <a href="https://science.nasa.gov/photojournal/pluto-color-map/" target="_blank" rel="noopener">新视野号 PIA11707</a>，NASA / JHUAPL / SwRI，南部缺图区域由程序补绘<br>
    自转参数 · NASA / JPL NAIF PCK<br>哈雷彗星星历 · NASA / JPL Horizons</p>`;

export function shell(physics: SolarSystemPhysics): string {
  const nav = NAV_IDS.map((id, idx) => {
    const s = physics.bodyMap.get(id)!.spec;
    return `<button class="planet-pill" data-nav-id="${id}" title="飞往${s.nameZh} (${idx === 10 ? 'C' : idx})">
      <i class="planet-mini mini-${id}" style="--planet:${s.colorHex}"></i><span>${s.nameZh}</span>
    </button>`;
  }).join('');
  return `<div class="hud-shell" id="hud-shell">
    <header class="hud-top">
      <button id="brand" aria-label="HELIOS 返回全景">
        <svg viewBox="0 0 62 52" class="brand-logo" aria-hidden="true">
          <defs><radialGradient id="helio-gold" cx=".32" cy=".26"><stop stop-color="#fff7d7"/><stop offset="1" stop-color="#efad57"/></radialGradient></defs>
          <g transform="rotate(-29 31 26)" stroke="#ffdc9d" stroke-width="1.5" fill="none">
            <ellipse cx="31" cy="26" rx="31" ry="8.6"/><circle cx="31" cy="26" r="15" fill="url(#helio-gold)" stroke="none"/>
            <path d="M15 33.4Q31 36.6 47 33.4" stroke="#23182a" stroke-width="2.4"/>
            <path d="M0 26a31 8.6 0 0 0 62 0"/><circle cx="55" cy="20.5" r="2" fill="#fff3da"/>
          </g>
        </svg>
        <span>HELIOS<small>太阳系观测站</small></span>
      </button>
      <nav class="mode-nav glass" aria-label="探索方式">
        ${tab('btn-explore', 'explore', '自由探索', true)}
        ${tab('btn-well', 'well', '引力势井')}
        ${tab('btn-tour', 'tour', '星际巡游')}
        ${tab('btn-toggle-lab', 'lab', '物理实验室')}
      </nav>
      <div class="top-actions">
        ${tool('btn-sound', 'mute', '开启环境音')}
        ${tool('btn-photo', 'camera', '保存照片 (P)')}
        ${tool('btn-cinematic', 'clean', '纯净观星 (H)')}
        ${tool('btn-full', 'enter', '全屏')}
        ${tool('btn-help', 'help', '操作指南')}
      </div>
    </header>
    <nav class="planet-nav" aria-label="天体导航">${nav}</nav>
    <div class="view-tools">
      ${tool('btn-reset-view', 'home', '回到全景 (R)')}
      ${tool('btn-layers', 'layers', '观测图层与比例尺')}
      <div class="zoom-tools glass">
        ${tool('btn-zoom-in', 'plus', '放大')}
        ${tool('btn-zoom-out', 'minus', '缩小')}
      </div>
    </div>
    <button type="button" id="btn-ring" class="glass" hidden>${icon('orbit')}环带探测</button>
    <div class="well-tools glass" hidden>
      <span><i></i>浅　　深</span><button data-profile="overview" class="is-active">斜俯视</button><button data-profile="side">侧视</button>
      <button id="btn-well-layers">调节深度</button>
      <button id="btn-probe">探针</button>
    </div>
    <div class="tour-card glass" hidden>
      <small class="kicker" id="tour-count"></small><h2 id="tour-title"></h2>
      <p id="tour-note"></p>
      <div class="tour-transport">
        ${tool('tour-prev', 'prev', '上一站')}
        ${tool('tour-pause', 'pause', '暂停巡游')}
        ${tool('tour-next', 'next', '下一站')}
        <button id="tour-stop">结束巡游</button>
      </div><i id="tour-progress"></i>
    </div>
    <footer class="hud-bottom">
      <button id="btn-toggle-info" title="打开天体遥测" aria-label="天体遥测">
        <span class="kicker" id="focus-en">SOLAR SYSTEM</span>
        <span class="focus-title"><strong id="focus-name">太阳系</strong>${icon('right')}</span>
      </button>
      <div class="time-deck glass">
        <button id="btn-time" title="设置时间与星历" aria-label="设置时间与星历">
          ${icon('date')}<span><span id="time-utc">—</span><small id="time-jd">—</small></span>
        </button>
        <div class="transport">
          ${tool('btn-reverse', 'reverse', '时间倒流')}
          ${tool('btn-slower', 'prev', '降低速度')}
          ${tool('btn-play', 'pause', '暂停 (Space)')}
          ${tool('btn-faster', 'next', '提高速度')}
        </div>
        <button id="btn-speed" title="选择模拟速度"><span></span>${icon('down')}</button>
      </div>
      <div class="footer-tools">
        <button id="btn-scale">${icon('layers')}<span id="scale-title">观星比例</span></button>
        <button id="btn-ruler">${icon('measure')}光程测量</button>
      </div>
    </footer>
    ${panel('drawer-left', '物理实验室', 'ORBITAL LAB', lab)}
    ${panel('drawer-right', '天体遥测', 'TELEMETRY', '<div id="inspector-body"></div>')}
    ${panel('drawer-layers', '观测图层', 'FIELD OF VIEW', layers)}
    ${panel('drawer-time', '模拟时间', 'TIME CONTROL', time)}
    ${panel('drawer-ring', '环带探测', 'RING SCANNER', `
      <p class="hint">点按光环或拖动剖面图，移动青色标线。</p>
      <div class="ring-heading"><strong id="ring-name"></strong><output for="rng-ring" id="ring-radius"></output></div>
      <div class="ring-strip">
        <canvas id="ring-profile" height="1" aria-hidden="true"></canvas>
        <input id="rng-ring" type="range" aria-label="环带距行星中心的距离，单位千米" step="1"/>
      </div>
      <div id="ring-zones" class="segmented"></div>
      <div class="spec-list">
        <div class="spec-row"><span>圆轨道速度</span><span id="ring-speed"></span></div>
        <div class="spec-row"><span>绕行一周</span><span id="ring-period"></span></div>
      </div>
      <p class="hint" id="ring-tip"></p>`)}
    ${panel('drawer-probe', '引力探针', 'GRAVITY PROBE', `
      <p>点按势井网格移动探针，或选择一个轨道半径。青色圆环标出相同的日心距离。</p>
      <div class="segmented">
        <button data-au="0.387">水星轨道</button><button data-au="1">地球轨道</button><button data-au="5.2">木星轨道</button>
      </div>
      <div class="range-field"><label for="rng-probe">日心距</label><output id="probe-au"></output>
        <input id="rng-probe" type="range" min="-1" max="1.5" step="0.001" value="0" /></div>
      <div class="spec-list">
        <div class="spec-row"><span>太阳引力加速度</span><span id="probe-g"></span></div>
        <div class="spec-row"><span>圆轨道速度</span><span id="probe-orbit"></span></div>
        <div class="spec-row"><span>逃逸速度</span><span id="probe-escape"></span></div>
        <div class="spec-row"><span>圆轨道周期</span><span id="probe-period"></span></div>
      </div>
      <p class="hint">读数只计当前太阳质量（<span id="probe-mass"></span>）的引力。网格叠加了行星的引力示意，深度与质量均经过压缩。</p>`)}
    ${panel('drawer-help', '操作指南', 'FIELD GUIDE', help)}
    ${panel('drawer-ruler', '光程测量', 'LIGHT TIME', `
      <label>起点<select id="ruler-a"></select></label>
      <label>终点<select id="ruler-b"></select></label>
      <div class="spec-list">
        <div class="spec-row"><span>当前直线距离</span><span id="ruler-km"></span></div>
        <div class="spec-row"><span>天文单位</span><span id="ruler-au"></span></div>
        <div class="spec-row"><span>单程光行时</span><span id="ruler-light"></span></div>
      </div>
      <p class="hint">按三维空间中两点的瞬时距离和真空光速估算，未计入目标在传播期间的运动。光点按示意速度移动。</p>
      <button id="btn-fit" class="primary">${icon('home')}同时查看两端</button>`)}
    <button class="cinematic-exit" id="btn-exit-cinematic" type="button">${icon('exit')}退出纯净</button>
    <div id="toast" role="status" aria-live="polite"></div>
  </div>`;
}
