import {
  DEG2RAD,
  G_ASTRO,
  J2000_JD,
  SOLAR_MASS_KG,
  TWO_PI,
} from './constants';
import { EQUATOR_KM } from './rings';

export type BodyCategory = 'star' | 'planet' | 'dwarf' | 'moon' | 'comet' | 'custom';

export interface KeplerElements {
  /** Semi-major axis in AU */
  a: number;
  /** Orbital eccentricity (0 <= e < 1 for ellipses) */
  e: number;
  /** Inclination to ecliptic (or parent equatorial plane for moons) in degrees */
  i: number;
  /** Argument of perihelion / periapsis (omega) in degrees */
  omega: number;
  /** Longitude of ascending node (Omega) in degrees */
  Omega: number;
  /** Mean anomaly at epoch in degrees */
  M0: number;
  /** Epoch Julian Date (defaults to J2000.0) */
  epochJD?: number;
}

export interface CelestialBodySpec {
  id: string;
  name: string;
  nameZh: string;
  symbol: string;
  category: BodyCategory;
  parentId: string | null;
  massKg: number;
  massSolar: number;
  radiusKm: number;
  obliquityDeg: number;
  /** Sidereal rotation period in hours (negative = retrograde) */
  rotationPeriodHours: number;
  albedo: number;
  meanTempK: number;
  surfaceGravityMs2: number;
  escapeVelocityKms: number;
  orbitalPeriodDays: number;
  colorHex: string;
  orbitColorHex: string;
  atmosphereColorHex?: string;
  atmosphereIntensity?: number;
  hasRings?: boolean;
  ringInnerRatio?: number;
  ringOuterRatio?: number;
  elements?: KeplerElements;
  /** Optional epoch-specific osculating elements (e.g., JPL Horizons 2061 return for 1P/Halley) */
  epochElements?: Array<{
    minJD: number;
    maxJD: number;
    elements: KeplerElements;
    sourceNote: string;
  }>;
  compositionZh: string;
  summaryZh: string;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * NASA JPL J2000.0 Mean Elements & Physical Parameters
 * Planets: Standish (1992) / JPL Horizons J2000.0
 * Halley's Comet: JPL SBDB 1P/Halley (1986 perihelion epoch)
 * Moons: JPL Planetary Satellite Mean Orbital Parameters
 */
export const SOLAR_SYSTEM_CATALOG: CelestialBodySpec[] = [
  {
    id: 'sun',
    name: 'Sun',
    nameZh: '太阳',
    symbol: '☉',
    category: 'star',
    parentId: null,
    massKg: 1.98847e30,
    massSolar: 1.0,
    radiusKm: 696_340,
    obliquityDeg: 7.25,
    rotationPeriodHours: 609.12,
    albedo: 0,
    meanTempK: 5778,
    surfaceGravityMs2: 274.0,
    escapeVelocityKms: 617.7,
    orbitalPeriodDays: 0,
    colorHex: '#ffcf70',
    orbitColorHex: '#f5b963',
    compositionZh: '73.5% 氢 · 24.8% 氦 · 1.7% 重元素',
    summaryZh: 'G2V 型主序黄矮星，占据太阳系 99.86% 的总质量，核心氢聚变释放巨大辐射压与引力场，主导整个行星系统的动力学演化。',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    nameZh: '水星',
    symbol: '☿',
    category: 'planet',
    parentId: 'sun',
    massKg: 3.3011e23,
    massSolar: 3.3011e23 / SOLAR_MASS_KG,
    radiusKm: 2439.7,
    obliquityDeg: 0.034,
    rotationPeriodHours: 1407.6,
    albedo: 0.088,
    meanTempK: 440,
    surfaceGravityMs2: 3.7,
    escapeVelocityKms: 4.25,
    orbitalPeriodDays: 87.969,
    colorHex: '#b4aca3',
    orbitColorHex: '#9da5b4',
    elements: {
      a: 0.38709927,
      e: 0.20563593,
      i: 7.00497902,
      omega: 29.12703035,
      Omega: 48.33076593,
      M0: 174.79252722,
    },
    compositionZh: '巨大铁镍核心 (85% 半径) · 硅酸盐幔壳',
    summaryZh: '太阳系最内侧行星，具有 3:2 自转-公转共振与显著轨道偏心率 (e=0.206)，其近日点每世纪 43 角秒的反常进动是广义相对论的经典验证。',
  },
  {
    id: 'venus',
    name: 'Venus',
    nameZh: '金星',
    symbol: '♀',
    category: 'planet',
    parentId: 'sun',
    massKg: 4.8675e24,
    massSolar: 4.8675e24 / SOLAR_MASS_KG,
    radiusKm: 6051.8,
    obliquityDeg: 177.36,
    rotationPeriodHours: -5832.5,
    albedo: 0.76,
    meanTempK: 737,
    surfaceGravityMs2: 8.87,
    escapeVelocityKms: 10.36,
    orbitalPeriodDays: 224.701,
    colorHex: '#e6c896',
    orbitColorHex: '#d8b67b',
    atmosphereColorHex: '#f6cf8a',
    atmosphereIntensity: 0.85,
    elements: {
      a: 0.72333566,
      e: 0.00677672,
      i: 3.39467605,
      omega: 54.92262463,
      Omega: 76.67984255,
      M0: 50.37663232,
    },
    compositionZh: '96.5% CO₂ 浓密大气 · 硫酸云层 · 92 bar 气压',
    summaryZh: '拥有近乎正圆的轨道与罕见的逆向自转（自转周期长于公转周期），极端失控温室效应使其成为太阳系表面最炽热的行星。',
  },
  {
    id: 'earth',
    name: 'Earth',
    nameZh: '地球',
    symbol: '⊕',
    category: 'planet',
    parentId: 'sun',
    massKg: 5.97219e24,
    massSolar: 5.97219e24 / SOLAR_MASS_KG,
    radiusKm: 6371.0,
    obliquityDeg: 23.439,
    rotationPeriodHours: 23.9345,
    albedo: 0.306,
    meanTempK: 288,
    surfaceGravityMs2: 9.807,
    escapeVelocityKms: 11.186,
    orbitalPeriodDays: 365.256,
    colorHex: '#5fa3f5',
    orbitColorHex: '#4f9cf9',
    atmosphereColorHex: '#5cb3ff',
    atmosphereIntensity: 0.95,
    elements: {
      a: 1.00000261,
      e: 0.01671123,
      i: 0.00005,
      omega: 102.93768193,
      Omega: 0.0,
      M0: 357.52910918,
    },
    compositionZh: '78% N₂ · 21% O₂ 大气 · 液态水海洋 · 活跃磁场',
    summaryZh: '位于太阳宜居带核心，23.44° 黄赤交角造就四季更替，强偶极磁场与大气瑞利散射共同守护着已知宇宙中唯一的液态水生物圈。',
  },
  {
    id: 'mars',
    name: 'Mars',
    nameZh: '火星',
    symbol: '♂',
    category: 'planet',
    parentId: 'sun',
    massKg: 6.4171e23,
    massSolar: 6.4171e23 / SOLAR_MASS_KG,
    radiusKm: 3389.5,
    obliquityDeg: 25.19,
    rotationPeriodHours: 24.6229,
    albedo: 0.17,
    meanTempK: 210,
    surfaceGravityMs2: 3.721,
    escapeVelocityKms: 5.027,
    orbitalPeriodDays: 686.98,
    colorHex: '#d9764c',
    orbitColorHex: '#d46c4e',
    atmosphereColorHex: '#e8956b',
    atmosphereIntensity: 0.45,
    elements: {
      a: 1.52371034,
      e: 0.0933941,
      i: 1.84969142,
      omega: 286.50222962,
      Omega: 49.55953891,
      M0: 19.3870,
    },
    compositionZh: '氧化铁玄武岩地表 · 稀薄 CO₂ 大气 · 干冰极冠',
    summaryZh: '自转周期与倾角酷似地球，表面分布太阳系最高的奥林帕斯火山与水手号峡谷，轨道偏心率 e=0.093 使其南北半球季节长度显著不对称。',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    nameZh: '木星',
    symbol: '♃',
    category: 'planet',
    parentId: 'sun',
    massKg: 1.89813e27,
    massSolar: 1.89813e27 / SOLAR_MASS_KG,
    radiusKm: 69_911,
    obliquityDeg: 3.13,
    rotationPeriodHours: 9.925,
    albedo: 0.503,
    meanTempK: 165,
    surfaceGravityMs2: 24.79,
    escapeVelocityKms: 59.5,
    orbitalPeriodDays: 4332.59,
    colorHex: '#d8b48a',
    orbitColorHex: '#c9a075',
    atmosphereColorHex: '#d8b088',
    atmosphereIntensity: 0.35,
    elements: {
      a: 5.202887,
      e: 0.04838624,
      i: 1.30439695,
      omega: 273.867,
      Omega: 100.47390909,
      M0: 20.0202,
    },
    compositionZh: '89% H₂ · 10% He · 液态金属氢深层内核',
    summaryZh: '太阳系最大的气态巨行星，质量超过其余所有行星之和的 2.5 倍，足以将日-木系统质心拉出太阳光球之外；9.9 小时极速自转驱动剧烈纬向急流与大红斑风暴。',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    nameZh: '土星',
    symbol: '♄',
    category: 'planet',
    parentId: 'sun',
    massKg: 5.6834e26,
    massSolar: 5.6834e26 / SOLAR_MASS_KG,
    radiusKm: 58_232,
    obliquityDeg: 26.73,
    rotationPeriodHours: 10.656,
    albedo: 0.342,
    meanTempK: 134,
    surfaceGravityMs2: 10.44,
    escapeVelocityKms: 35.5,
    orbitalPeriodDays: 10_759.22,
    colorHex: '#e6d2a4',
    orbitColorHex: '#d9c38d',
    atmosphereColorHex: '#e8d4a0',
    atmosphereIntensity: 0.3,
    hasRings: true,
    ringInnerRatio: 66900 / EQUATOR_KM.saturn,
    ringOuterRatio: 140612 / EQUATOR_KM.saturn,
    elements: {
      a: 9.53667594,
      e: 0.05386179,
      i: 2.48599187,
      omega: 339.392,
      Omega: 113.66242448,
      M0: 317.0207,
    },
    compositionZh: '96% H₂ · 3% He · 99.9% 水冰微粒行星环',
    summaryZh: '平均密度低于液态水的气态巨行星，拥有横跨 28 万公里但平均厚度仅数十米的壮丽冰晶光环，受卫星轨道共振雕琢出卡西尼环缝与恩克环缝。',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    nameZh: '天王星',
    symbol: '⛢',
    category: 'planet',
    parentId: 'sun',
    massKg: 8.681e25,
    massSolar: 8.681e25 / SOLAR_MASS_KG,
    radiusKm: 25_362,
    obliquityDeg: 97.77,
    rotationPeriodHours: -17.24,
    albedo: 0.3,
    meanTempK: 76,
    surfaceGravityMs2: 8.69,
    escapeVelocityKms: 21.3,
    orbitalPeriodDays: 30_688.5,
    colorHex: '#8ad9e6',
    orbitColorHex: '#73c6d9',
    atmosphereColorHex: '#8ee6f2',
    atmosphereIntensity: 0.55,
    hasRings: true,
    ringInnerRatio: 37850 / EQUATOR_KM.uranus,
    ringOuterRatio: 51600 / EQUATOR_KM.uranus,
    elements: {
      a: 19.18916464,
      e: 0.04725744,
      i: 0.77263783,
      omega: 96.998857,
      Omega: 74.01692503,
      M0: 142.2386,
    },
    compositionZh: '水-氨-甲烷超临界冰幔 · 2.3% 甲烷蓝绿大气',
    summaryZh: '冰巨星，97.77° 的极端自转倾角令其近乎“躺”在黄道面上侧滚公转，两极各自经历长达 42 年的连续极昼与极夜。',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    nameZh: '海王星',
    symbol: '♆',
    category: 'planet',
    parentId: 'sun',
    massKg: 1.02413e26,
    massSolar: 1.02413e26 / SOLAR_MASS_KG,
    radiusKm: 24_622,
    obliquityDeg: 28.32,
    rotationPeriodHours: 16.11,
    albedo: 0.29,
    meanTempK: 72,
    surfaceGravityMs2: 11.15,
    escapeVelocityKms: 23.5,
    orbitalPeriodDays: 60_182.0,
    colorHex: '#4f7df7',
    orbitColorHex: '#4c73e6',
    atmosphereColorHex: '#5a8dff',
    atmosphereIntensity: 0.65,
    elements: {
      a: 30.06992276,
      e: 0.00859048,
      i: 1.77004347,
      omega: 273.187,
      Omega: 131.78422574,
      M0: 256.228,
    },
    compositionZh: '高压水氨甲烷幔 · 2100 km/h 超音速风带',
    summaryZh: '人类首颗通过牛顿引力摄动数学预言而非偶然观测发现的行星，内部热流驱动着太阳系最猛烈的超音速大气急流。',
  },
  {
    id: 'pluto',
    name: 'Pluto',
    nameZh: '冥王星',
    symbol: '♇',
    category: 'dwarf',
    parentId: 'sun',
    massKg: 1.303e22,
    massSolar: 1.303e22 / SOLAR_MASS_KG,
    radiusKm: 1188.3,
    obliquityDeg: 122.53,
    rotationPeriodHours: -153.29,
    albedo: 0.58,
    meanTempK: 44,
    surfaceGravityMs2: 0.62,
    escapeVelocityKms: 1.21,
    orbitalPeriodDays: 90_560.0,
    colorHex: '#cdb9a5',
    orbitColorHex: '#a38f82',
    atmosphereColorHex: '#7eb8ff',
    atmosphereIntensity: 0.44,
    elements: {
      a: 39.48211675,
      e: 0.2488273,
      i: 17.14001206,
      omega: 113.76329,
      Omega: 110.30393684,
      M0: 14.53,
    },
    compositionZh: '氮冰 · 甲烷冰 · 汤博区心形固态氮平原',
    summaryZh: '柯伊伯带代表性矮行星，拥有高达 17.14° 的轨道倾角与 0.249 偏心率，与海王星维持着稳定的 2:3 平均运动共振，因此永不相撞。',
  },
  {
    id: 'halley',
    name: '1P/Halley',
    nameZh: '哈雷彗星',
    symbol: '☄',
    category: 'comet',
    parentId: 'sun',
    massKg: 2.2e14,
    massSolar: 2.2e14 / SOLAR_MASS_KG,
    radiusKm: 5.5,
    obliquityDeg: 0,
    rotationPeriodHours: 52.8,
    albedo: 0.04,
    meanTempK: 170,
    surfaceGravityMs2: 0.0005,
    escapeVelocityKms: 0.002,
    orbitalPeriodDays: 27_510.0,
    colorHex: '#7ef2ff',
    orbitColorHex: '#5bd8e8',
    elements: {
      // NASA/JPL Horizons (JPL#75, DE441) osculating elements at J2000.0 (2000-01-01 12:00 TDB)
      a: 17.9215495,
      e: 0.96727020,
      i: 162.19604,
      omega: 112.44962,
      Omega: 59.50787,
      M0: 65.84890,
      epochJD: J2000_JD,
    },
    epochElements: [
      {
        // Covers 2050-01-01 to 2080-01-01 using JPL Horizons (JPL#75, DE441) 2061 return osculating orbit
        minJD: 2469807.5,
        maxJD: 2480765.5,
        sourceNote: 'NASA/JPL Horizons (JPL#75, DE441) 2061-Jul-28 perihelion osculating elements',
        elements: {
          a: 17.7355786371, // q / (1 - e), q = 0.5927819456 AU
          e: 0.9665767671,
          i: 161.9651213,
          omega: 112.0521038,
          Omega: 59.3923157,
          M0: 0.0,
          epochJD: 2474034.220125, // 2061-07-28 17:17 TDB perihelion Tp
        },
      },
    ],
    compositionZh: '水冰与尘埃彗核 · 太阳风离子尾 · 辐射压尘埃尾',
    summaryZh: '著名的逆行短周期彗星（倾角 162.3°，偏心率 0.967），近日点速度高达 54.6 km/s，太阳辐射令冰核升华形成永远背向太阳的蔚蓝离子尾与弯曲尘埃尾。',
  },

  // === Major Natural Satellites (Moons) ===
  {
    id: 'moon',
    name: 'Moon',
    nameZh: '月球',
    symbol: '☽',
    category: 'moon',
    parentId: 'earth',
    massKg: 7.342e22,
    massSolar: 7.342e22 / SOLAR_MASS_KG,
    radiusKm: 1737.4,
    obliquityDeg: 6.68,
    rotationPeriodHours: 655.728,
    albedo: 0.136,
    meanTempK: 220,
    surfaceGravityMs2: 1.62,
    escapeVelocityKms: 2.38,
    orbitalPeriodDays: 27.32166,
    colorHex: '#c8ccd4',
    orbitColorHex: '#8d99ae',
    elements: {
      a: 0.002569555, // 384,400 km
      e: 0.0549,
      i: 5.145,
      omega: 318.15,
      Omega: 125.08,
      M0: 135.27,
    },
    compositionZh: '斜长岩高地 · 玄武岩月海 · 潮汐锁定',
    summaryZh: '地球唯一的天然卫星，以 1:1 潮汐锁定始终以同一面朝向地球，其引力潮汐稳定了地球自转轴倾角并驱动全球海洋潮汐。',
  },
  {
    id: 'io',
    name: 'Io',
    nameZh: '木卫一 · 伊奥',
    symbol: 'I',
    category: 'moon',
    parentId: 'jupiter',
    massKg: 8.9319e22,
    massSolar: 8.9319e22 / SOLAR_MASS_KG,
    radiusKm: 1821.6,
    obliquityDeg: 0.05,
    rotationPeriodHours: 42.459,
    albedo: 0.63,
    meanTempK: 110,
    surfaceGravityMs2: 1.796,
    escapeVelocityKms: 2.558,
    orbitalPeriodDays: 1.769138,
    colorHex: '#e8d46b',
    orbitColorHex: '#d4be59',
    elements: {
      a: 0.002819, // 421,700 km
      e: 0.0041,
      i: 0.05,
      omega: 84.13,
      Omega: 43.977,
      M0: 342.02,
    },
    compositionZh: '硫磺与硅酸盐火山地表 · 剧烈潮汐加热',
    summaryZh: '与木卫二、木卫三构成精妙的 1:2:4 拉普拉斯轨道共振，木星强引力引起的潮汐揉捏使其成为太阳系火山活动最剧烈的天体。',
  },
  {
    id: 'europa',
    name: 'Europa',
    nameZh: '木卫二 · 欧罗巴',
    symbol: 'II',
    category: 'moon',
    parentId: 'jupiter',
    massKg: 4.7998e22,
    massSolar: 4.7998e22 / SOLAR_MASS_KG,
    radiusKm: 1560.8,
    obliquityDeg: 0.1,
    rotationPeriodHours: 85.228,
    albedo: 0.67,
    meanTempK: 102,
    surfaceGravityMs2: 1.314,
    escapeVelocityKms: 2.025,
    orbitalPeriodDays: 3.551181,
    colorHex: '#d5cbbd',
    orbitColorHex: '#b8b0a4',
    elements: {
      a: 0.004486, // 671,034 km
      e: 0.009,
      i: 0.47,
      omega: 88.97,
      Omega: 219.106,
      M0: 171.02,
    },
    compositionZh: '冰壳之下 100 km 深全球液态咸水海洋',
    summaryZh: '表面布满红褐色裂纹的平滑水冰外壳，潮汐加热维持着冰层下方的全球地下海洋，是寻找地外生命最具潜力的天体之一。',
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    nameZh: '木卫三 · 盖尼米得',
    symbol: 'III',
    category: 'moon',
    parentId: 'jupiter',
    massKg: 1.4819e23,
    massSolar: 1.4819e23 / SOLAR_MASS_KG,
    radiusKm: 2634.1,
    obliquityDeg: 0.2,
    rotationPeriodHours: 171.709,
    albedo: 0.43,
    meanTempK: 110,
    surfaceGravityMs2: 1.428,
    escapeVelocityKms: 2.741,
    orbitalPeriodDays: 7.154553,
    colorHex: '#a99e90',
    orbitColorHex: '#968b7e',
    elements: {
      a: 0.007155, // 1,070,412 km
      e: 0.0013,
      i: 0.2,
      omega: 192.42,
      Omega: 63.552,
      M0: 317.54,
    },
    compositionZh: '硅酸盐岩核 · 水冰壳 · 内禀偶极磁场',
    summaryZh: '太阳系体积最大的卫星（大于水星），也是唯一已知拥有自身内禀磁层的卫星，与木卫一、木卫二锁定在 1:2:4 拉普拉斯共振中。',
  },
  {
    id: 'callisto',
    name: 'Callisto',
    nameZh: '木卫四 · 卡利斯托',
    symbol: 'IV',
    category: 'moon',
    parentId: 'jupiter',
    massKg: 1.0759e23,
    massSolar: 1.0759e23 / SOLAR_MASS_KG,
    radiusKm: 2410.3,
    obliquityDeg: 0.19,
    rotationPeriodHours: 400.536,
    albedo: 0.22,
    meanTempK: 134,
    surfaceGravityMs2: 1.235,
    escapeVelocityKms: 2.44,
    orbitalPeriodDays: 16.68902,
    colorHex: '#7d756d',
    orbitColorHex: '#756f68',
    elements: {
      a: 0.012585, // 1,882,709 km
      e: 0.0074,
      i: 0.192,
      omega: 52.64,
      Omega: 298.848,
      M0: 181.41,
    },
    compositionZh: '古老撞击坑冰岩混合地表',
    summaryZh: '伽利略卫星最外侧成员，处于木星强辐射带之外，保留了超过 40 亿年太阳系早期最密集的撞击坑地貌。',
  },
  {
    id: 'titan',
    name: 'Titan',
    nameZh: '土卫六 · 泰坦',
    symbol: 'VI',
    category: 'moon',
    parentId: 'saturn',
    massKg: 1.3452e23,
    massSolar: 1.3452e23 / SOLAR_MASS_KG,
    radiusKm: 2574.7,
    obliquityDeg: 0.3,
    rotationPeriodHours: 382.68,
    albedo: 0.22,
    meanTempK: 94,
    surfaceGravityMs2: 1.352,
    escapeVelocityKms: 2.639,
    orbitalPeriodDays: 15.945,
    colorHex: '#e3a857',
    orbitColorHex: '#d49a4c',
    atmosphereColorHex: '#f0b254',
    atmosphereIntensity: 0.7,
    elements: {
      a: 0.008168, // 1,221,870 km
      e: 0.0288,
      i: 0.3485,
      omega: 180.53,
      Omega: 28.06,
      M0: 163.31,
    },
    compositionZh: '1.45 bar 浓密氮气霾层 · 液态甲烷湖泊',
    summaryZh: '太阳系唯一拥有浓密大气层和稳定地表液体循环的卫星，表面存在由液态甲烷和乙烷构成的河流、降雨与海洋。',
  },
];

/**
 * Solve Kepler's equation M = E - e * sin(E) using Newton-Raphson (with Halley's third-order safeguard).
 */
export function solveKeplerEquation(M: number, e: number): number {
  // Normalize M to [-PI, PI]
  let mNorm = ((M % TWO_PI) + TWO_PI) % TWO_PI;
  if (mNorm > Math.PI) mNorm -= TWO_PI;

  // High-accuracy initial guess even for e -> 0.99 (Halley's comet)
  let E = e < 0.8 ? mNorm + e * Math.sin(mNorm) : Math.sign(mNorm || 1) * Math.PI * 0.85;
  if (Math.abs(mNorm) < 0.2 && e > 0.8) {
    E = Math.cbrt(6 * mNorm);
  }

  for (let iter = 0; iter < 30; iter++) {
    const sinE = Math.sin(E);
    const cosE = Math.cos(E);
    const f = E - e * sinE - mNorm;
    if (Math.abs(f) < 1e-13) break;
    const fPrime = 1 - e * cosE;
    const fDoublePrime = e * sinE;
    // Halley's method step for fast convergence near perihelion at high eccentricity
    const delta = f / (fPrime - (0.5 * f * fDoublePrime) / fPrime);
    E -= delta;
    if (Math.abs(delta) < 1e-13) break;
  }
  return E;
}

/**
 * Convert Keplerian elements at a given Julian Date to 3D Cartesian state vectors (r, v)
 * in Three.js right-handed Y-up ecliptic coordinates:
 *   X = Vernal Equinox (x_ecl)
 *   Y = North Ecliptic Pole (z_ecl)
 *   Z = -y_ecl (so prograde orbits move counter-clockwise when viewed from +Y)
 */
export function keplerToCartesian(
  el: KeplerElements,
  jd: number,
  mu: number
): { pos: Vec3; vel: Vec3 } {
  const epoch = el.epochJD ?? J2000_JD;
  const dt = jd - epoch;

  // Mean motion n = sqrt(mu / a^3) in rad / day
  const n = Math.sqrt(mu / (el.a * el.a * el.a));
  const M = el.M0 * DEG2RAD + n * dt;

  const E = solveKeplerEquation(M, el.e);
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const sqrtOneMinusE2 = Math.sqrt(Math.max(1e-12, 1 - el.e * el.e));

  // Position & velocity in perifocal (orbital) plane
  const xOrb = el.a * (cosE - el.e);
  const yOrb = el.a * sqrtOneMinusE2 * sinE;

  const r = el.a * (1 - el.e * cosE);
  const vFactor = Math.sqrt(mu * el.a) / r;
  const vxOrb = -vFactor * sinE;
  const vyOrb = vFactor * sqrtOneMinusE2 * cosE;

  // Rotation angles
  const w = el.omega * DEG2RAD;
  const O = el.Omega * DEG2RAD;
  const inc = el.i * DEG2RAD;

  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  // Perifocal -> Ecliptic rotation matrix columns P and Q
  const Px = cosO * cosW - sinO * sinW * cosI;
  const Py = sinO * cosW + cosO * sinW * cosI;
  const Pz = sinW * sinI;

  const Qx = -cosO * sinW - sinO * cosW * cosI;
  const Qy = -sinO * sinW + cosO * cosW * cosI;
  const Qz = cosW * sinI;

  const xEcl = Px * xOrb + Qx * yOrb;
  const yEcl = Py * xOrb + Qy * yOrb;
  const zEcl = Pz * xOrb + Qz * yOrb;

  const vxEcl = Px * vxOrb + Qx * vyOrb;
  const vyEcl = Py * vxOrb + Qy * vyOrb;
  const vzEcl = Pz * vxOrb + Qz * vyOrb;

  // Map Ecliptic (xEcl, yEcl, zEcl) -> Three.js Y-up right-handed (X, Y, Z) = (xEcl, zEcl, -yEcl)
  return {
    pos: { x: xEcl, y: zEcl, z: -yEcl },
    vel: { x: vxEcl, y: vzEcl, z: -vyEcl },
  };
}

/**
 * Generate N sample points along an analytic Keplerian orbit for smooth reference ellipse rendering.
 */
export function sampleKeplerOrbit(el: KeplerElements, segments = 256): Vec3[] {
  const pts: Vec3[] = [];
  const w = el.omega * DEG2RAD;
  const O = el.Omega * DEG2RAD;
  const inc = el.i * DEG2RAD;

  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  const Px = cosO * cosW - sinO * sinW * cosI;
  const Py = sinO * cosW + cosO * sinW * cosI;
  const Pz = sinW * sinI;

  const Qx = -cosO * sinW - sinO * cosW * cosI;
  const Qy = -sinO * sinW + cosO * cosW * cosI;
  const Qz = cosW * sinI;

  const sqrtOneMinusE2 = Math.sqrt(Math.max(1e-12, 1 - el.e * el.e));

  for (let k = 0; k <= segments; k++) {
    const E = (k / segments) * TWO_PI;
    const xOrb = el.a * (Math.cos(E) - el.e);
    const yOrb = el.a * sqrtOneMinusE2 * Math.sin(E);

    const xEcl = Px * xOrb + Qx * yOrb;
    const yEcl = Py * xOrb + Qy * yOrb;
    const zEcl = Pz * xOrb + Qz * yOrb;

    pts.push({ x: xEcl, y: zEcl, z: -yEcl });
  }
  return pts;
}

export function getElementsForEpoch(
  spec: CelestialBodySpec,
  jd: number
): KeplerElements | undefined {
  if (spec.epochElements) {
    for (const entry of spec.epochElements) {
      if (jd >= entry.minJD && jd <= entry.maxJD) {
        return entry.elements;
      }
    }
  }
  return spec.elements;
}

export function getGravitationalParam(massSolar: number): number {
  return G_ASTRO * massSolar;
}
