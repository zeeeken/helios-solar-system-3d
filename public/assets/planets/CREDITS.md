# HELIOS 观测素材与数据来源

## 行星和月球

本目录的 11 张 `2k_*.jpg` 来自 [Solar System Scope, Solar Textures](https://www.solarsystemscope.com/textures/)，采用 [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) 许可。

* 水星、金星、火星、木星、土星、天王星、海王星和月球各一张。金星使用云顶图。
* 地球使用白昼、夜景、云层三张图。

原作者为可视化做过调色和缺失区域重建。HELIOS 使用球面映射、缩略显示、实时光照、云层混合和部分基于亮度的凹凸效果。明暗纹理不等同于实测高程。

## 木星的四颗大卫星

四张地图均由 USGS、JPL 与 Caltech 提供，经 NASA Science 3D Resources 发布。HELIOS 将地图投影到同步自转的球面上并实时着色。

* [木卫一 Io (B)](https://science.nasa.gov/3d-resources/jupiter-io-b/) 对应 `nasa_io.jpg`
* [木卫二 Europa](https://science.nasa.gov/3d-resources/jupiter-europa/) 对应 `nasa_europa.jpg`
* [木卫三 Ganymede](https://science.nasa.gov/3d-resources/jupiter-ganymede/) 对应 `nasa_ganymede.jpg`
* [木卫四 Callisto](https://science.nasa.gov/3d-resources/jupiter-callisto/) 对应 `nasa_callisto.jpg`

## 冥王星

`nasa_pluto.jpg` 取自 [Pluto Color Map, PIA11707](https://science.nasa.gov/photojournal/pluto-color-map/)，由 NASA / Johns Hopkins University Applied Physics Laboratory / Southwest Research Institute 提供。使用新视野号拼图的 2048 像素宽版本，着色器在缺少观测的南部区域混入程序纹理。补绘部分仅用于视觉连续性。

## 天球和运动数据

* [Deep Star Maps 2020, SVS 4851](https://svs.gsfc.nasa.gov/4851/) 由 NASA's Scientific Visualization Studio 的 Ernie Wright 制作。项目沿用从去亮星版本生成的 4K 银河底图 `../milkyway_2020_4k.jpg`，经过色调映射、坐标转换与亮度调节。
* [Hipparcos and Tycho Catalogues, I/239/hip_main](https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I%2F239%2Fhip_main)，ESA (1997)，通过 CDS VizieR 提供。项目使用其中 5,041 颗亮星。
* [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) 提供 1P/Halley 在 J2000 和 2061 回归附近的参考轨道根数。运行时使用本地数据。
* [NAIF 行星常数 pck00011.tpc](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc)，NASA / JPL。自转朝向取 J2000 极点、本初子午线和平均角速度，省略周期项和极点进动。
* [土星环](https://pds-rings.seti.org/saturn/saturn_rings_table.html)和[天王星环](https://pds-rings.seti.org/uranus/uranus_rings_table.html)的主要环带位置与光学厚度参考 NASA PDS Ring-Moon Systems Node。[JPL 行星参数表](https://ssd.jpl.nasa.gov/planets/phys_par.html)给出赤道半径。环带颜色、细纹和颗粒均为程序生成，天王星窄环适当加宽以便观测。

其他程序生成的光晕、粒子、环带、地形补绘和合成音效仅作示意。素材来源不表示相关机构认可或参与本项目。
