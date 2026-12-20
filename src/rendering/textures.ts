import * as THREE from 'three';
import { EQUATOR_KM, saturnDepth, uranusDepth } from '../physics/rings';
import { assetUrl } from './assets';

/**
 * Deterministic 3D spherical procedural texture generator.
 * All noise is evaluated on the 3D unit sphere (x, y, z) to eliminate UV seam
 * discontinuities and polar pinching artifacts completely.
 */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Permutation table for fast 3D gradient noise
const PERM = new Uint8Array(512);
(() => {
  const rng = mulberry32(421987);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
})();

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function grad3(hash: number, x: number, y: number, z: number): number {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

export function noise3D(x: number, y: number, z: number): number {
  const X = Math.floor(x) & 255;
  const Y = Math.floor(y) & 255;
  const Z = Math.floor(z) & 255;

  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);
  const zf = z - Math.floor(z);

  const u = fade(xf);
  const v = fade(yf);
  const w = fade(zf);

  const A = PERM[X] + Y;
  const AA = PERM[A] + Z;
  const AB = PERM[A + 1] + Z;
  const B = PERM[X + 1] + Y;
  const BA = PERM[B] + Z;
  const BB = PERM[B + 1] + Z;

  return lerp(
    lerp(
      lerp(grad3(PERM[AA], xf, yf, zf), grad3(PERM[BA], xf - 1, yf, zf), u),
      lerp(grad3(PERM[AB], xf, yf - 1, zf), grad3(PERM[BB], xf - 1, yf - 1, zf), u),
      v
    ),
    lerp(
      lerp(grad3(PERM[AA + 1], xf, yf, zf - 1), grad3(PERM[BA + 1], xf - 1, yf, zf - 1), u),
      lerp(grad3(PERM[AB + 1], xf, yf - 1, zf - 1), grad3(PERM[BB + 1], xf - 1, yf - 1, zf - 1), u),
      v
    ),
    w
  );
}

function fbm3(x: number, y: number, z: number, octaves = 5, lacunarity = 2.05, gain = 0.5): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3D(x * freq, y * freq, z * freq);
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / norm;
}

interface Crater {
  x: number;
  y: number;
  z: number;
  r: number;
  depth: number;
  brightRays: boolean;
}

function generateCraters(seed: number, count: number, minR: number, maxR: number): Crater[] {
  const rng = mulberry32(seed);
  const craters: Crater[] = [];
  for (let i = 0; i < count; i++) {
    const u = rng() * 2 - 1;
    const phi = rng() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const r = minR + Math.pow(rng(), 2.2) * (maxR - minR);
    craters.push({
      x: s * Math.cos(phi),
      y: u,
      z: s * Math.sin(phi),
      r,
      depth: 0.35 + rng() * 0.65,
      brightRays: rng() > 0.72,
    });
  }
  return craters;
}

function sampleCraters(nx: number, ny: number, nz: number, craters: Crater[]): { height: number; ejecta: number } {
  let height = 0;
  let ejecta = 0;
  for (let i = 0; i < craters.length; i++) {
    const c = craters[i];
    const dx = nx - c.x;
    const dy = ny - c.y;
    const dz = nz - c.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < c.r * 2.1) {
      const q = dist / c.r;
      if (q < 1.0) {
        // Parabolic bowl + tiny central peak for big basins
        const bowl = (q * q - 1.0) * c.depth;
        const peak = c.r > 0.14 && q < 0.25 ? (0.25 - q) * 1.4 * c.depth : 0;
        height += bowl * 0.55 + peak * 0.2;
      } else if (q < 1.35) {
        // Raised crater rim
        const rimT = (q - 1.0) / 0.35;
        height += Math.sin(rimT * Math.PI) * 0.22 * c.depth;
      }
      if (c.brightRays && q > 0.9 && q < 2.1) {
        const rayMask = (1 - (q - 0.9) / 1.2) * 0.25;
        ejecta += rayMask;
      }
    }
  }
  return { height, ejecta };
}

function createCanvasTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PlanetTextureSet {
  map: THREE.Texture;
  bumpMap?: THREE.Texture;
  cloudsMap?: THREE.Texture;
  nightMap?: THREE.Texture;
}

// Keep the first frame independent of image decoding or a slow network. Each
// shared sampler starts with an albedo swatch, then receives the local map.
const maps: Record<string, string> = {
  mercury: '2k_mercury', venus: '2k_venus_atmosphere', earth: '2k_earth_daymap',
  mars: '2k_mars', jupiter: '2k_jupiter', saturn: '2k_saturn',
  uranus: '2k_uranus', neptune: '2k_neptune', moon: '2k_moon', pluto: 'nasa_pluto',
  io: 'nasa_io', europa: 'nasa_europa', ganymede: 'nasa_ganymede', callisto: 'nasa_callisto',
};

function mappedTexture(name: string, fallback: string, color = true): THREE.Texture {
  const tile = document.createElement('canvas');
  tile.width = 2;
  tile.height = 1;
  const ctx = tile.getContext('2d')!;
  ctx.fillStyle = fallback;
  ctx.fillRect(0, 0, 2, 1);
  const tex = new THREE.Texture(tile);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  const image = new Image();
  image.decoding = 'async';
  image.onload = () => {
    tex.dispose();
    tex.image = image;
    tex.needsUpdate = true;
  };
  image.onerror = () => console.warn('Planet texture unavailable, keeping fallback:', name);
  image.src = assetUrl('planets/' + name + '.jpg');
  return tex;
}

function renderEquirectangular(
  width: number,
  height: number,
  pixelFn: (
    nx: number,
    ny: number,
    nz: number,
    lat: number,
    lon: number,
    outColor: [number, number, number],
    outExtra: [number, number, number] // [bump, roughness, extra/night]
  ) => void,
  options: { bump?: boolean } = {}
): PlanetTextureSet {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(width, height);
  const cData = colorImg.data;

  let bumpCanvas: HTMLCanvasElement | undefined;
  let bumpImg: ImageData | undefined;
  let bData: Uint8ClampedArray | undefined;
  if (options.bump) {
    bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = width;
    bumpCanvas.height = height;
    bumpImg = bumpCanvas.getContext('2d')!.createImageData(width, height);
    bData = bumpImg.data;
  }

  const rgb: [number, number, number] = [0, 0, 0];
  const extra: [number, number, number] = [0.5, 0.85, 0];

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const lat = (0.5 - v) * Math.PI; // +PI/2 north pole -> -PI/2 south pole
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const lon = (u - 0.5) * Math.PI * 2;
      const nx = cosLat * Math.cos(lon);
      const ny = sinLat;
      const nz = cosLat * Math.sin(lon);

      extra[0] = 0.5;
      extra[1] = 0.85;
      extra[2] = 0;
      pixelFn(nx, ny, nz, lat, lon, rgb, extra);

      const idx = (y * width + x) * 4;
      cData[idx] = clamp(Math.round(rgb[0]), 0, 255);
      cData[idx + 1] = clamp(Math.round(rgb[1]), 0, 255);
      cData[idx + 2] = clamp(Math.round(rgb[2]), 0, 255);
      cData[idx + 3] = 255;

      if (bData) {
        const bv = clamp(Math.round(extra[0] * 255), 0, 255);
        bData[idx] = bv;
        bData[idx + 1] = bv;
        bData[idx + 2] = bv;
        bData[idx + 3] = 255;
      }
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  const result: PlanetTextureSet = {
    map: createCanvasTexture(colorCanvas, true),
  };
  if (bumpCanvas && bumpImg) {
    bumpCanvas.getContext('2d')!.putImageData(bumpImg, 0, 0);
    result.bumpMap = createCanvasTexture(bumpCanvas, false);
  }
  return result;
}

const textureCache = new Map<string, PlanetTextureSet>();

export function getPlanetTextures(id: string, colorHex: string): PlanetTextureSet {
  const cached = textureCache.get(id);
  if (cached) return cached;
  let set: PlanetTextureSet;

  if (maps[id]) {
    const map = mappedTexture(maps[id], colorHex);
    set = { map };
    if (id === 'earth') {
      set.nightMap = mappedTexture('2k_earth_nightmap', '#000000');
      set.cloudsMap = mappedTexture('2k_earth_clouds', '#000000', false);
    } else if (['moon', 'mercury', 'mars', 'io', 'europa', 'ganymede', 'callisto'].includes(id)) {
      // Restrained luminance-based relief. This is not an elevation measurement.
      set.bumpMap = map;
    }
    textureCache.set(id, set);
    return set;
  }

  switch (id) {
    case 'titan': {
      set = renderEquirectangular(256, 128, (nx, ny, nz, lat, _lon, rgb) => {
        const n = fbm3(nx * 2.5, ny * 5.0, nz * 2.5, 3);
        const pole = smoothstep(0.6, 0.95, Math.abs(lat) / (Math.PI * 0.5));
        rgb[0] = lerp(234 + n * 14, 186, pole * 0.45);
        rgb[1] = lerp(168 + n * 12, 126, pole * 0.45);
        rgb[2] = lerp(74 + n * 8, 58, pole * 0.45);
      });
      break;
    }

    default: {
      // Irregular small bodies and user-launched gas giants
      const seed = id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
      const craters = generateCraters(seed, 32, 0.05, 0.2);
      const isRogue = id === 'rogue';
      set = renderEquirectangular(
        256,
        128,
        (nx, ny, nz, lat, _lon, rgb, extra) => {
          const n = fbm3(nx * 3.5 + (seed % 7), ny * 3.5, nz * 3.5, 4);
          const cr = sampleCraters(nx, ny, nz, craters);
          if (isRogue) {
            const band = Math.sin((lat + n * 0.2) * 14) * 0.5 + 0.5;
            rgb[0] = lerp(168, 224, band);
            rgb[1] = lerp(92, 138, band);
            rgb[2] = lerp(78, 104, band);
          } else {
            const v = clamp(0.45 + n * 0.35 + cr.height * 0.35, 0.12, 0.92);
            rgb[0] = v * 176;
            rgb[1] = v * 168;
            rgb[2] = v * 158;
          }
          extra[0] = clamp(0.5 + cr.height * 0.45 + n * 0.2, 0, 1);
        },
        { bump: true }
      );
      break;
    }
  }

  textureCache.set(id, set);
  return set;
}

/** Face-on opacity is stored separately from ice color so the same map
 * drives oblique views, sunlight transmission and the ice particle sampler. */
export function createPlanetaryRingTexture(
  planetId: 'saturn' | 'uranus', inner: number, outer: number,
): THREE.DataTexture {
  const width = 4096;
  const data = new Uint8Array(width * 4);
  const rand = mulberry32(90807);
  for (let x = 0; x < width; x++) {
    const radius = lerp(inner, outer, (x + 0.5) / width) * EQUATOR_KM[planetId];
    const i = x * 4;
    if (planetId === 'saturn') {
      // Non-periodic fine bands sit over a slowly varying ice albedo.
      const wave = noise3D(radius / 1880, 0.33, 0.72);
      const detail = noise3D(radius / 276, 0.59, 0.5);
      const fine = noise3D(radius / 59, 0.1, 0.76);
      const ripple = clamp(0.56 * wave + 0.77 * detail + 0.57 * fine + 0.4 * (rand() - 0.5), -1, 1);
      const tau = saturnDepth(radius, ripple);
      const b = radius >= 91975 && radius < 117570;
      const a = radius >= 122050 && radius < 136770;
      const gain = (b ? 181 + 17 * Math.min(3.5, tau) : a ? 193 + 22 * tau : 155)
        + 30 * ripple + 11 * wave + 10 * detail;
      const warm = b ? 1 : a ? 0.55 : 0.26;
      data[i] = clamp(Math.round(gain), 0, 255);
      data[i + 1] = clamp(Math.round(gain * (0.983 - 0.052 * warm)), 0, 255);
      data[i + 2] = clamp(Math.round(gain * (0.968 - 0.145 * warm)), 0, 255);
      data[i + 3] = Math.round((1 - Math.exp(-tau)) * 255);
    } else {
      data.set([166, 192, 213, Math.round((1 - Math.exp(-uranusDepth(radius))) * 255)], i);
    }
  }
  // A mipmapped 1D radial lookup keeps narrow gaps stable under motion even
  // when the projected thickness of the entire ring is just a few pixels.
  const tex = new THREE.DataTexture(data, width, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft physical radial glow sprite (for Solar corona halo & comet coma).
 */
export function createRadialGlowTexture(
  innerColor = 'rgba(255, 246, 214, 1)',
  midColor = 'rgba(255, 178, 72, 0.42)',
  outerColor = 'rgba(255, 110, 20, 0)',
  farMidColor?: string
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.18, innerColor);
  grad.addColorStop(0.42, midColor);
  if (farMidColor) {
    grad.addColorStop(0.74, farMidColor);
  }
  grad.addColorStop(1.0, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
