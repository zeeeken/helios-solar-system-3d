import * as THREE from 'three';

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

function ridged3(x: number, y: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise3D(x * freq, y * freq, z * freq));
    sum += amp * n * n;
    norm += amp;
    freq *= 2.1;
    amp *= 0.5;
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
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  cloudsMap?: THREE.CanvasTexture;
  nightMap?: THREE.CanvasTexture;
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
  options: { bump?: boolean; roughness?: boolean; night?: boolean } = {}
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

  let roughCanvas: HTMLCanvasElement | undefined;
  let roughImg: ImageData | undefined;
  let rData: Uint8ClampedArray | undefined;
  if (options.roughness) {
    roughCanvas = document.createElement('canvas');
    roughCanvas.width = width;
    roughCanvas.height = height;
    roughImg = roughCanvas.getContext('2d')!.createImageData(width, height);
    rData = roughImg.data;
  }

  let nightCanvas: HTMLCanvasElement | undefined;
  let nightImg: ImageData | undefined;
  let nData: Uint8ClampedArray | undefined;
  if (options.night) {
    nightCanvas = document.createElement('canvas');
    nightCanvas.width = width;
    nightCanvas.height = height;
    nightImg = nightCanvas.getContext('2d')!.createImageData(width, height);
    nData = nightImg.data;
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
      if (rData) {
        const rv = clamp(Math.round(extra[1] * 255), 0, 255);
        rData[idx] = rv;
        rData[idx + 1] = rv;
        rData[idx + 2] = rv;
        rData[idx + 3] = 255;
      }
      if (nData) {
        const nv = clamp(extra[2], 0, 1);
        nData[idx] = clamp(Math.round(nv * 255), 0, 255);
        nData[idx + 1] = clamp(Math.round(nv * 200), 0, 255);
        nData[idx + 2] = clamp(Math.round(nv * 115), 0, 255);
        nData[idx + 3] = 255;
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
  if (roughCanvas && roughImg) {
    roughCanvas.getContext('2d')!.putImageData(roughImg, 0, 0);
    result.roughnessMap = createCanvasTexture(roughCanvas, false);
  }
  if (nightCanvas && nightImg) {
    nightCanvas.getContext('2d')!.putImageData(nightImg, 0, 0);
    result.nightMap = createCanvasTexture(nightCanvas, true);
  }
  return result;
}

const textureCache = new Map<string, PlanetTextureSet>();

export function getPlanetTextures(id: string): PlanetTextureSet {
  const cached = textureCache.get(id);
  if (cached) return cached;

  let set: PlanetTextureSet;

  switch (id) {
    case 'mercury': {
      const craters = generateCraters(101, 68, 0.035, 0.24);
      set = renderEquirectangular(
        512,
        256,
        (nx, ny, nz, _lat, _lon, rgb, extra) => {
          const base = fbm3(nx * 3.2, ny * 3.2, nz * 3.2, 5);
          const mineral = fbm3(nx * 2.2 + 4.1, ny * 2.2, nz * 2.2 - 3.3, 4);
          const fine = fbm3(nx * 16, ny * 16, nz * 16, 3);
          const cr = sampleCraters(nx, ny, nz, craters);
          const h = clamp(0.5 + base * 0.32 + fine * 0.14 + cr.height * 0.48, 0, 1);
          const shade = 0.44 + h * 0.44 + cr.ejecta * 0.42;
          // Subtle MESSENGER bluish-slate vs warm ochre silicate plains contrast
          const coolShift = smoothstep(-0.2, 0.35, mineral);
          rgb[0] = shade * lerp(192, 162, coolShift);
          rgb[1] = shade * lerp(178, 166, coolShift);
          rgb[2] = shade * lerp(164, 178, coolShift);
          extra[0] = h;
        },
        { bump: true }
      );
      break;
    }

    case 'venus': {
      set = renderEquirectangular(
        512,
        256,
        (nx, ny, nz, lat, lon, rgb, extra) => {
          const warp = fbm3(nx * 2.4 + 3.1, ny * 2.4, nz * 2.4, 4);
          // Akatsuki-style Y-shaped equatorial super-rotation chevron waves
          const chevron = Math.sin(lon * 2.0 + Math.abs(lat) * 4.5 + warp * 3.2) * 0.5 + 0.5;
          const bands = Math.sin(lat * 12.0 + warp * 4.2) * 0.5 + 0.5;
          const swirl = fbm3(nx * 4.6 + warp * 1.5, ny * 8.5, nz * 4.6 - warp * 1.5, 5);
          const t = clamp(0.34 + bands * 0.24 + chevron * 0.20 + swirl * 0.34, 0, 1);
          rgb[0] = lerp(176, 248, t);
          rgb[1] = lerp(132, 218, t);
          rgb[2] = lerp(74, 158, t);
          extra[0] = t;
        },
        { bump: true }
      );
      break;
    }

    case 'earth': {
      set = renderEquirectangular(
        1024,
        512,
        (nx, ny, nz, lat, _lon, rgb, extra) => {
          const absLat = Math.abs(lat) / (Math.PI * 0.5);
          // Domain-warped continents with sharp fractal coastline micro-detail
          const wx = fbm3(nx * 1.6 + 1.2, ny * 1.6 - 0.7, nz * 1.6 + 2.1, 3);
          const wy = fbm3(nx * 1.6 - 2.3, ny * 1.6 + 1.9, nz * 1.6 - 1.1, 3);
          const contBase = fbm3(nx * 2.1 + wx * 0.65, ny * 2.1 + wy * 0.65, nz * 2.1 + wx * 0.5, 6);
          const coastDetail = fbm3(nx * 9.5 - wy * 1.1, ny * 9.5 + wx * 1.1, nz * 9.5, 4) * 0.14;
          const microDetail = noise3D(nx * 26.0, ny * 26.0, nz * 26.0) * 0.035;
          const cont = contBase + coastDetail + microDetail;
          const mountain = ridged3(nx * 8.0, ny * 8.0, nz * 8.0, 5);
          const moisture = fbm3(nx * 4.2 + 5.2, ny * 4.2, nz * 4.2 - 3.4, 4);

          const seaLevel = 0.04;
          const polarIce = smoothstep(0.76, 0.89, absLat + cont * 0.14);

          if (polarIce > 0.55) {
            rgb[0] = lerp(225, 246, polarIce);
            rgb[1] = lerp(234, 250, polarIce);
            rgb[2] = lerp(244, 255, polarIce);
            extra[0] = 0.58;
            extra[1] = 0.72;
            extra[2] = 0;
          } else if (cont < seaLevel) {
            // Bathymetric ocean shading (abyssal indigo -> shallow cyan-teal shelf)
            const depth = clamp((seaLevel - cont) / 0.52, 0, 1);
            const shelf = Math.pow(1 - depth, 3.2);
            rgb[0] = lerp(11, 32, shelf);
            rgb[1] = lerp(34, 108, shelf);
            rgb[2] = lerp(82, 162, shelf);
            extra[0] = 0.45;
            extra[1] = 0.18; // Glossy ocean specular reflection!
            extra[2] = 0;
          } else {
            // Land elevation & climate biomes
            const elev = clamp((cont - seaLevel) / 0.55, 0, 1);
            const mtn = elev * mountain;
            const arid = smoothstep(-0.15, 0.35, moisture) * (1 - smoothstep(0.15, 0.55, Math.abs(absLat - 0.32)));

            // Forest green -> savanna olive -> desert sand -> alpine rock -> snow
            let r = lerp(42, 152, arid);
            let g = lerp(96, 138, arid);
            let b = lerp(48, 86, arid);

            // Subtropical golden desert
            const desert = smoothstep(0.42, 0.8, arid);
            r = lerp(r, 198, desert);
            g = lerp(g, 168, desert);
            b = lerp(b, 118, desert);

            // Mountain rock & snow peaks
            const rock = smoothstep(0.32, 0.68, mtn + elev * 0.4);
            r = lerp(r, 118, rock);
            g = lerp(g, 112, rock);
            b = lerp(b, 106, rock);

            const snow = smoothstep(0.66, 0.85, mtn + elev * 0.45 + absLat * 0.28);
            r = lerp(r, 238, snow);
            g = lerp(g, 242, snow);
            b = lerp(b, 248, snow);

            rgb[0] = r;
            rgb[1] = g;
            rgb[2] = b;
            extra[0] = clamp(0.5 + elev * 0.3 + mtn * 0.25, 0, 1);
            extra[1] = 0.88; // Matte terrain

            // Procedural coastal & temperate urban night lights
            const coastal = smoothstep(0.28, 0.0, elev);
            const temperate = 1 - smoothstep(0.18, 0.65, Math.abs(absLat - 0.35));
            const cityCluster = fbm3(nx * 24 + 9.1, ny * 24, nz * 24 - 4.2, 3);
            const cityPoints = noise3D(nx * 68, ny * 68, nz * 68);
            const lights =
              smoothstep(0.22, 0.55, cityCluster) *
              smoothstep(0.15, 0.68, cityPoints) *
              (0.45 + coastal * 0.75) *
              temperate;
            extra[2] = clamp(lights * 1.4, 0, 1);
          }
        },
        { bump: true, roughness: true, night: true }
      );

      // Generate translucent cloud deck texture
      const cw = 1024, ch = 512;
      const cloudCanvas = document.createElement('canvas');
      cloudCanvas.width = cw;
      cloudCanvas.height = ch;
      const cctx = cloudCanvas.getContext('2d')!;
      const cimg = cctx.createImageData(cw, ch);
      const cd = cimg.data;
      for (let y = 0; y < ch; y++) {
        const lat = (0.5 - (y + 0.5) / ch) * Math.PI;
        const cosL = Math.cos(lat), sinL = Math.sin(lat);
        for (let x = 0; x < cw; x++) {
          const lon = ((x + 0.5) / cw - 0.5) * Math.PI * 2;
          const nx = cosL * Math.cos(lon), ny = sinL, nz = cosL * Math.sin(lon);
          const swirl = fbm3(nx * 2.8 + 4.4, ny * 2.8, nz * 2.8 - 2.1, 3);
          const n = fbm3(nx * 4.5 + swirl * 1.25, ny * 6.0, nz * 4.5 - swirl * 1.25, 5);
          const alpha = smoothstep(0.06, 0.44, n);
          const idx = (y * cw + x) * 4;
          cd[idx] = 248;
          cd[idx + 1] = 250;
          cd[idx + 2] = 255;
          cd[idx + 3] = Math.round(alpha * 220);
        }
      }
      cctx.putImageData(cimg, 0, 0);
      set.cloudsMap = createCanvasTexture(cloudCanvas, true);
      break;
    }

    case 'mars': {
      const craters = generateCraters(404, 46, 0.038, 0.18);
      set = renderEquirectangular(
        512,
        256,
        (nx, ny, nz, lat, lon, rgb, extra) => {
          const absLat = Math.abs(lat) / (Math.PI * 0.5);
          const f = fbm3(nx * 3.2 + 2.1, ny * 3.2, nz * 3.2, 5);
          const dustBright = smoothstep(0.08, 0.52, fbm3(nx * 2.4 + 4.3, ny * 2.4, nz * 2.4, 4));
          const darkRegion = smoothstep(-0.08, 0.32, fbm3(nx * 2.1 - 1.5, ny * 2.1, nz * 2.1 + 2.4, 4));
          const cr = sampleCraters(nx, ny, nz, craters);

          // Valles Marineris equatorial canyon scar
          const canyonDist = Math.abs(lat + 0.14) * 9.5 + Math.max(0, Math.abs(lon - 0.4) - 0.55) * 3.8;
          const canyon = smoothstep(0.40, 0.0, canyonDist);

          // Olympus Mons volcanic shield peak near lat=+18 deg, lon=-133 deg (-2.32 rad)
          const olyDist = Math.hypot((lat - 0.32) / 0.16, (lon + 2.15) / 0.18);
          const olympus = smoothstep(1.0, 0.08, olyDist);

          const polar = smoothstep(0.83, 0.92, absLat + f * 0.085);
          let r = lerp(214, 118, darkRegion) + dustBright * 22 + f * 24 - canyon * 58 + olympus * 26;
          let g = lerp(110, 62, darkRegion) + dustBright * 16 + f * 18 - canyon * 38 + olympus * 14;
          let b = lerp(68, 44, darkRegion) + dustBright * 10 + f * 12 - canyon * 24 + olympus * 8;

          r = lerp(r, 244, polar);
          g = lerp(g, 240, polar);
          b = lerp(b, 238, polar);

          rgb[0] = r;
          rgb[1] = g;
          rgb[2] = b;
          extra[0] = clamp(0.48 + f * 0.24 + cr.height * 0.42 - canyon * 0.40 + olympus * 0.32, 0, 1);
        },
        { bump: true }
      );
      break;
    }

    case 'jupiter': {
      set = renderEquirectangular(1024, 512, (nx, ny, nz, lat, lon, rgb) => {
        const turb = fbm3(nx * 4.6, ny * 11.5, nz * 4.6, 5);
        const fine = fbm3(nx * 13.0 + turb * 1.35, ny * 24.0, nz * 13.0 - turb * 1.35, 4);
        const latW = lat + turb * 0.12 + fine * 0.032;

        const b1 = Math.sin(latW * 16.0);
        const b2 = Math.cos(latW * 28.0 + 0.7) * 0.52;
        const b3 = Math.sin(latW * 8.0 - 0.4) * 0.42;
        const bandVal = clamp(0.5 + (b1 * 0.46 + b2 * 0.30 + b3 * 0.24), 0, 1);

        // Cream zones -> warm ochre -> deep terracotta belts
        let r = lerp(152, 242, bandVal);
        let g = lerp(98, 222, bandVal);
        let b = lerp(66, 188, bandVal);

        // Subtle bluish-slate equatorial festoon plumes
        const eqZone = Math.exp(-Math.pow((lat - 0.10) * 9.5, 2));
        const festoon = smoothstep(0.18, 0.52, fine) * eqZone;
        r = lerp(r, 134, festoon * 0.55);
        g = lerp(g, 148, festoon * 0.42);
        b = lerp(b, 166, festoon * 0.65);

        // Juno-inspired bluish-slate swirling polar cyclone hood
        const pole = smoothstep(0.66, 0.96, Math.abs(lat) / (Math.PI * 0.5));
        r = lerp(r, 108, pole * 0.72);
        g = lerp(g, 118, pole * 0.68);
        b = lerp(b, 136, pole * 0.60);

        // Great Red Spot anticyclone with concentric sculpted vortex rings
        const dLat = (lat + 0.38) / 0.125;
        let dLon = lon - 0.6;
        if (dLon > Math.PI) dLon -= Math.PI * 2;
        if (dLon < -Math.PI) dLon += Math.PI * 2;
        const dLonScaled = dLon / 0.24;
        const spotDist = Math.sqrt(dLat * dLat + dLonScaled * dLonScaled);
        if (spotDist < 1.3) {
          const swirlAngle = (1.3 - spotDist) * 4.4;
          const spotNoise = noise3D(
            Math.cos(swirlAngle) * 2.8 + nx * 9,
            ny * 9,
            Math.sin(swirlAngle) * 2.8 + nz * 9
          );
          const ringBand = Math.sin(spotDist * 10.5) * 0.12;
          const spotMask = smoothstep(1.18, 0.20, spotDist);
          r = lerp(r, 214 + spotNoise * 20 + ringBand * 35, spotMask * 0.92);
          g = lerp(g, 84 + spotNoise * 16 + ringBand * 22, spotMask * 0.92);
          b = lerp(b, 50 + spotNoise * 10, spotMask * 0.92);
        }

        // Secondary bright Oval BA anticyclone
        const oLat = (lat + 0.56) / 0.055;
        let oLon = lon + 1.1;
        if (oLon > Math.PI) oLon -= Math.PI * 2;
        const oDist = Math.hypot(oLat, oLon / 0.10);
        if (oDist < 1.1) {
          const om = smoothstep(1.0, 0.25, oDist);
          r = lerp(r, 245, om * 0.75);
          g = lerp(g, 232, om * 0.75);
          b = lerp(b, 216, om * 0.75);
        }

        rgb[0] = r + fine * 15;
        rgb[1] = g + fine * 12;
        rgb[2] = b + fine * 9;
      });
      break;
    }

    case 'saturn': {
      set = renderEquirectangular(512, 256, (nx, ny, nz, lat, lon, rgb) => {
        const turb = fbm3(nx * 3.2, ny * 9.0, nz * 3.2, 4);
        const latW = lat + turb * 0.042;
        const band =
          0.5 +
          Math.sin(latW * 18.0) * 0.24 +
          Math.cos(latW * 32.0) * 0.13 +
          Math.sin(latW * 7.5) * 0.18;
        const t = clamp(band, 0, 1);

        let r = lerp(194, 245, t);
        let g = lerp(168, 226, t);
        let b = lerp(118, 174, t);

        // Authentic Cassini North Polar Hexagonal Jet Stream (lat > +68 deg)
        const polarLat = Math.abs(lat) / (Math.PI * 0.5);
        const hexMod = lat > 0 ? Math.cos(lon * 6.0) * 0.032 : 0;
        const pole = smoothstep(0.74, 0.93, polarLat + hexMod);
        const hexEdge = smoothstep(0.78, 0.84, polarLat + hexMod) * (1 - smoothstep(0.84, 0.90, polarLat + hexMod));
        r = lerp(r, 126, pole * 0.65) - hexEdge * 22;
        g = lerp(g, 148, pole * 0.55) - hexEdge * 10;
        b = lerp(b, 152, pole * 0.42) + hexEdge * 12;

        rgb[0] = r;
        rgb[1] = g;
        rgb[2] = b;
      });
      break;
    }

    case 'uranus': {
      set = renderEquirectangular(512, 256, (nx, ny, nz, lat, _lon, rgb) => {
        const haze = fbm3(nx * 2.5, ny * 6.0, nz * 2.5, 3);
        const band = Math.sin(lat * 10.0) * 0.06 + haze * 0.06;
        const poleBright = smoothstep(0.45, 0.95, Math.abs(lat) / (Math.PI * 0.5)) * 0.14;
        const t = clamp(0.5 + band + poleBright, 0, 1);
        rgb[0] = lerp(118, 178, t);
        rgb[1] = lerp(206, 236, t);
        rgb[2] = lerp(220, 242, t);
      });
      break;
    }

    case 'neptune': {
      set = renderEquirectangular(512, 256, (nx, ny, nz, lat, lon, rgb) => {
        const turb = fbm3(nx * 4.2, ny * 9.5, nz * 4.2, 4);
        const band = Math.sin((lat + turb * 0.08) * 14.0) * 0.28 + 0.5;
        const cirrus = smoothstep(0.28, 0.54, fbm3(nx * 7.8 + 3.2, ny * 20.0, nz * 7.8, 4));

        let r = lerp(28, 68, band);
        let g = lerp(66, 134, band);
        let b = lerp(182, 248, band);

        // High-altitude bright white methane cirrus streaks
        r = lerp(r, 206, cirrus * 0.62);
        g = lerp(g, 228, cirrus * 0.62);
        b = lerp(b, 255, cirrus * 0.62);

        // Great Dark Spot oval + companion bright "Scooter" methane cloud
        const dLat = (lat + 0.34) / 0.13;
        const dLon = (lon + 0.8) / 0.22;
        const spot = smoothstep(1.0, 0.18, Math.sqrt(dLat * dLat + dLon * dLon));
        const scooter = smoothstep(0.95, 0.2, Math.hypot((lat + 0.44) / 0.06, (lon + 0.68) / 0.12));
        r = lerp(r, 18, spot * 0.78);
        g = lerp(g, 38, spot * 0.78);
        b = lerp(b, 126, spot * 0.78);
        r = lerp(r, 232, scooter * 0.75);
        g = lerp(g, 242, scooter * 0.75);
        b = lerp(b, 255, scooter * 0.75);

        rgb[0] = r;
        rgb[1] = g;
        rgb[2] = b;
      });
      break;
    }

    case 'pluto': {
      const craters = generateCraters(909, 25, 0.05, 0.16);
      set = renderEquirectangular(
        512,
        256,
        (nx, ny, nz, lat, lon, rgb, extra) => {
          const n = fbm3(nx * 3.5, ny * 3.5, nz * 3.5, 5);
          const cr = sampleCraters(nx, ny, nz, craters);
          // Dark reddish Cthulhu Macula equatorial belt
          const macula = smoothstep(0.1, 0.55, -Math.abs(lat + 0.1) + 0.45 + n * 0.35);

          // Iconic heart-shaped bright nitrogen plain (Tombaugh Regio)
          const hx = (lon - 0.25) / 0.42;
          const hy = (lat - 0.12) / 0.36;
          const heartDist = Math.hypot(hx, hy - Math.sqrt(Math.abs(hx)) * 0.35);
          const heart = smoothstep(0.85, 0.45, heartDist);

          let r = lerp(206, 118, macula * 0.65) + n * 18;
          let g = lerp(182, 74, macula * 0.65) + n * 14;
          let b = lerp(156, 62, macula * 0.65) + n * 12;

          r = lerp(r, 240, heart);
          g = lerp(g, 232, heart);
          b = lerp(b, 220, heart);

          rgb[0] = r;
          rgb[1] = g;
          rgb[2] = b;
          extra[0] = clamp(0.5 + n * 0.2 + cr.height * 0.35 - heart * 0.15, 0, 1);
        },
        { bump: true }
      );
      break;
    }

    case 'moon': {
      const craters = generateCraters(1969, 65, 0.035, 0.22);
      set = renderEquirectangular(
        512,
        256,
        (nx, ny, nz, _lat, _lon, rgb, extra) => {
          const highlands = fbm3(nx * 2.4, ny * 2.4, nz * 2.4, 5);
          const maria = smoothstep(0.05, 0.35, -highlands);
          const fine = fbm3(nx * 14, ny * 14, nz * 14, 3);
          const cr = sampleCraters(nx, ny, nz, craters);
          const albedo = clamp(lerp(0.76, 0.34, maria) + fine * 0.08 + cr.ejecta * 0.32 + cr.height * 0.14, 0.18, 0.98);
          rgb[0] = albedo * 212;
          rgb[1] = albedo * 210;
          rgb[2] = albedo * 206;
          extra[0] = clamp(0.5 + highlands * 0.2 + cr.height * 0.48 + fine * 0.1, 0, 1);
        },
        { bump: true }
      );
      break;
    }

    case 'io': {
      set = renderEquirectangular(256, 128, (nx, ny, nz, _lat, _lon, rgb) => {
        const s = fbm3(nx * 4.5, ny * 4.5, nz * 4.5, 4);
        const frost = smoothstep(0.28, 0.55, fbm3(nx * 6.5 - 2.1, ny * 6.5, nz * 6.5 + 1.4, 3));
        const caldera = smoothstep(0.40, 0.56, Math.abs(noise3D(nx * 9.0, ny * 9.0, nz * 9.0)));
        const t = clamp(0.5 + s * 0.72, 0, 1);
        let r = lerp(218, 248, t);
        let g = lerp(124, 228, t);
        let b = lerp(34, 88, t);
        // White SO2 frost patches & dark volcanic calderas
        r = lerp(r, 242, frost * 0.45);
        g = lerp(g, 238, frost * 0.45);
        b = lerp(b, 212, frost * 0.45);
        r = lerp(r, 48, caldera * 0.85);
        g = lerp(g, 32, caldera * 0.85);
        b = lerp(b, 24, caldera * 0.85);
        rgb[0] = r;
        rgb[1] = g;
        rgb[2] = b;
      });
      break;
    }

    case 'europa': {
      set = renderEquirectangular(256, 128, (nx, ny, nz, _lat, _lon, rgb, extra) => {
        const base = fbm3(nx * 3.0, ny * 3.0, nz * 3.0, 4);
        const cracks = smoothstep(0.78, 0.96, ridged3(nx * 7.2, ny * 7.2, nz * 7.2, 4));
        rgb[0] = lerp(228 + base * 16, 142, cracks * 0.82);
        rgb[1] = lerp(222 + base * 15, 92, cracks * 0.82);
        rgb[2] = lerp(210 + base * 14, 68, cracks * 0.82);
        extra[0] = clamp(0.62 - cracks * 0.36, 0, 1);
      }, { bump: true });
      break;
    }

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
      // Ganymede, Callisto, custom asteroids, comets, rogue planets
      const seed = id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
      const craters = generateCraters(seed, 32, 0.05, 0.2);
      const isRogue = id.startsWith('custom_') && seed % 2 === 0;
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

/**
 * Generates high-resolution radial ring texture (color + optical depth alpha)
 * for Saturn (D, C, B, Cassini Division, A, Encke Gap, F rings) and Uranus.
 */
export function createPlanetaryRingTexture(planetId: 'saturn' | 'uranus'): THREE.CanvasTexture {
  const width = 1024;
  const height = 8;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1); // 0 = inner edge, 1 = outer edge
    let r = 225, g = 205, b = 170, a = 0;

    if (planetId === 'saturn') {
      // Fine high-frequency ringlet modulation
      const fine =
        Math.sin(t * 210) * 0.08 +
        Math.sin(t * 530 + 1.3) * 0.05 +
        Math.cos(t * 95) * 0.07;

      if (t < 0.08) {
        // Inner D ring (faint gossamer)
        a = smoothstep(0.0, 0.08, t) * 0.14;
        r = 165; g = 148; b = 128;
      } else if (t < 0.25) {
        // C (Crepe) ring — smoky translucent
        a = 0.22 + fine * 0.5;
        r = 178; g = 160; b = 136;
      } else if (t < 0.61) {
        // B ring — densest, brightest golden-ivory ring with rich ringlets
        const bProfile = smoothstep(0.24, 0.29, t) * smoothstep(0.625, 0.59, t);
        a = clamp((0.86 + fine) * bProfile, 0.1, 0.96);
        r = 236 + fine * 45;
        g = 216 + fine * 40;
        b = 180 + fine * 35;
      } else if (t < 0.68) {
        // Cassini Division — crisp resonant gap!
        a = 0.035;
        r = 95; g = 88; b = 80;
      } else if (t < 0.92) {
        // A ring with sharp Encke Gap at t ~ 0.855
        const encke = Math.abs(t - 0.855) < 0.011 ? 0.08 : 1.0;
        const aProfile = smoothstep(0.675, 0.70, t) * smoothstep(0.93, 0.90, t);
        a = clamp((0.64 + fine * 0.8) * aProfile * encke, 0.02, 0.82);
        r = 214 + fine * 35;
        g = 198 + fine * 30;
        b = 172 + fine * 28;
      } else if (t > 0.955 && t < 0.975) {
        // Narrow outer F ring braided strand
        a = 0.34;
        r = 228; g = 215; b = 195;
      }
    } else {
      // Uranus narrow icy charcoal-blue rings
      const bands = [0.18, 0.34, 0.48, 0.63, 0.88];
      for (const pos of bands) {
        const w = pos === 0.88 ? 0.032 : 0.015;
        const d = Math.abs(t - pos);
        if (d < w) {
          a = Math.max(a, (1 - d / w) * (pos === 0.88 ? 0.42 : 0.22));
        }
      }
      r = 165; g = 218; b = 232;
    }

    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      data[idx] = clamp(Math.round(r), 0, 255);
      data[idx + 1] = clamp(Math.round(g), 0, 255);
      data[idx + 2] = clamp(Math.round(b), 0, 255);
      data[idx + 3] = clamp(Math.round(clamp(a, 0, 1) * 255), 0, 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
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
