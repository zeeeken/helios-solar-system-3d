# HELIOS · 3D 太阳系真实物理模拟系统

基于真实天体力学规律构建的高精度 3D 太阳系 N 体物理模拟与深空天文台观测系统。

- **在线访问（GitHub Pages · Fastly 全球 CDN）**：`https://zeeeken.github.io/helios-solar-system-3d/`
- **静态资源 CDN 镜像（jsDelivr Multi-CDN）**：`https://cdn.jsdelivr.net/gh/zeeeken/helios-solar-system-3d@gh-pages/`

## 核心物理引擎

- **四阶 Yoshida 辛积分器（4th-Order Symplectic Integrator）**：保相空间体积与长期能量守恒（年际相对能量漂移低至 $10^{-11}\sim 10^{-9}$），支持时间正演与可逆倒流。
- **完整 N 体相互引力耦合**：太阳、八大行星、冥王星、哈雷彗星以及用户实时注入的实验天体之间均计算真实牛顿万有引力，支持太阳系质心（SSB）摆动观测。
- **广义相对论 1PN 修正**：引入太阳施瓦西测地线一阶后牛顿项，还原水星近日点每世纪 43 角秒的相对论进动。
- **NASA JPL J2000.0 真实星历初始化**：通过牛顿-哈雷法求解开普勒方程 $M = E - e\sin E$，支持实时当前 UTC 星历、J2000.0 历元与 2061 年哈雷彗星近日点回归。
- **自然卫星系统**：地球月球（1:1 潮汐锁定）、木星四颗伽利略卫星（1:2:4 拉普拉斯共振：木卫一/二/三/四）、土星土卫六（泰坦）。

## 视觉与交互特性

- **真实天球方位银河与 Hipparcos 亮星背景**：采用 NASA/Goddard SVS 4851 去亮星 4K 银河底图（从官方 EXR 离线色调映射生成，存放于 `public/assets/milkyway_2020_4k.jpg`）叠加 ESA Hipparcos 星表（VizieR `I/239/hip_main`，5,041 颗 $V \le 6$ 亮星）。统一 J2000 赤道坐标 → J2000 黄道坐标（黄赤交角 $23.4392911^\circ$）→ 场景轴 $(x_{\text{ecl}}, z_{\text{ecl}}, -y_{\text{ecl}})$，天球仅响应相机旋转，无平移视差或穿星现象。
- **全程序化 3D 球面 PBR 纹理与自定义 GLSL 着色器**：零 UV 接缝与极点畸变，包含沸腾太阳光球与体积日冕、地球昼夜晨昏线/海洋高光/城市夜景灯光/独立云层/瑞利大气散射、土星光环卡西尼环缝与实时行星本影投影、哈雷彗星双彗尾（背日离子尾 + 弯曲尘埃尾）。
- **交互式物理实验室**：黑洞风格史瓦西 3D 引力势阱、开普勒第二定律等面积扫掠扇区、实时速度/引力加速度矢量、太阳系质心（SSB）实时追踪标尺、太阳质量扰动实验（$0.2\,M_\odot \to 2.5\,M_\odot$）、自定义小行星/彗星/流浪巨行星入轨发射。
- **三种空间比例尺**：观星美学 / 真实轨道 (1:1 AU) / 真实尺寸 (1:1 物理半径比例)。

## 天文素材来源与署名

- **银河底图**：NASA's Scientific Visualization Studio (SVS 4851), *Deep Star Maps 2020*, Ernie Wright, based on ESA Gaia DR2 & Tycho-2 — https://svs.gsfc.nasa.gov/4851/
- **亮星星表**：ESA (1997), *The Hipparcos and Tycho Catalogues* (`I/239/hip_main`, $V_{\text{mag}} \le 6$), via CDS VizieR — https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I%2F239%2Fhip_main
- **1P/哈雷 2061 回归与 J2000 星历**：NASA/JPL Horizons (`JPL#75`, `DE441`) 瞬时轨道根数（2061 近日点 $T_p = \text{JD } 2474034.220125$，2061-07-28 17:17 TDB）。

## 快捷键

- `Space`：暂停 / 播放
- `0`–`9`：快速聚焦太阳、水星至海王星、冥王星
- `C`：聚焦哈雷彗星
- `R`：重置全景视角
- `H`：切换纯净观星模式（隐藏全部 HUD）

## 本地开发与构建

```bash
npm install
npm run dev
npm run build
```
