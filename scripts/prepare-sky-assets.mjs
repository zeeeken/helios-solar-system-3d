import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';

const ROOT = process.cwd();
const TSV_PATH = path.join(ROOT, 'references', 'hipparcos-vmag6.tsv');
const OUT_TS_PATH = path.join(ROOT, 'src', 'data', 'hipparcosCatalog.ts');
const OUT_JPG_PATH = path.join(ROOT, 'public', 'assets', 'milkyway_2020_4k.jpg');
const EXR_PATH =
  process.argv[2] ||
  'C:\\Users\\Kevin\\.gemini\\antigravity\\brain\\e8cd9e3b-73bc-4143-945e-52a5dfe8698f\\scratch\\milkyway_2020_4k.exr';

const DEG2RAD = Math.PI / 180;
// J2000.0 Mean Obliquity of the Ecliptic (IAU 1976 / 2006): 23° 26' 21.448"
const OBLIQUITY_J2000_RAD = 23.4392911 * DEG2RAD;
const COS_EPS = Math.cos(OBLIQUITY_J2000_RAD);
const SIN_EPS = Math.sin(OBLIQUITY_J2000_RAD);

/**
 * Convert ICRS/J2000 Equatorial (RA deg, Dec deg) -> J2000 Ecliptic -> Three.js Scene Axis (xEcl, zEcl, -yEcl)
 */
function eqDegToSceneDir(raDeg, decDeg) {
  const ra = raDeg * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const cosDec = Math.cos(dec);
  const xEq = cosDec * Math.cos(ra);
  const yEq = cosDec * Math.sin(ra);
  const zEq = Math.sin(dec);

  // Equatorial -> Ecliptic (rotation by +eps around +X Vernal Equinox)
  const xEcl = xEq;
  const yEcl = yEq * COS_EPS + zEq * SIN_EPS;
  const zEcl = -yEq * SIN_EPS + zEq * COS_EPS;

  // Match src/physics/ephemeris.ts scene convention: (X, Y, Z) = (xEcl, zEcl, -yEcl)
  return [xEcl, zEcl, -yEcl];
}

// === 1. Parse Hipparcos Vmag <= 6 TSV ===
function buildHipparcosCatalog() {
  const raw = fs.readFileSync(TSV_PATH, 'utf8');
  const lines = raw.split(/\r?\n/);

  let headerIdx = -1;
  let colHip = -1;
  let colRa = -1;
  let colDec = -1;
  let colVmag = -1;
  let colBV = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.startsWith('#')) continue;
    const cols = line.split('\t').map((c) => c.trim());
    if (cols.includes('HIP') && cols.includes('_RA.icrs') && cols.includes('_DE.icrs')) {
      headerIdx = i;
      colHip = cols.indexOf('HIP');
      colRa = cols.indexOf('_RA.icrs');
      colDec = cols.indexOf('_DE.icrs');
      colVmag = cols.indexOf('Vmag');
      colBV = cols.indexOf('B-V');
      break;
    }
  }

  if (headerIdx < 0) {
    throw new Error('Could not find Hipparcos header row in TSV.');
  }

  const stars = [];
  let skippedInvalid = 0;
  let missingBV = 0;
  const landmarks = new Map();
  const landmarkHips = new Map([
    [32349, 'Sirius'],
    [30438, 'Canopus'],
    [69673, 'Arcturus'],
    [91262, 'Vega'],
    [24608, 'Capella'],
    [24436, 'Rigel'],
    [27989, 'Betelgeuse'],
    [21421, 'Aldebaran'],
    [11767, 'Polaris'],
  ]);

  // Skip headerIdx + 1 (units row) and headerIdx + 2 (dashes divider row)
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.startsWith('#')) continue;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('---') || trimmed.includes('deg\tdeg')) continue;

    const cols = line.split('\t');
    if (cols.length < 4) continue;

    const hip = Number.parseInt((cols[colHip] ?? '').trim(), 10);
    const ra = Number.parseFloat((cols[colRa] ?? '').trim());
    const dec = Number.parseFloat((cols[colDec] ?? '').trim());
    const vmag = Number.parseFloat((cols[colVmag] ?? '').trim());
    const bvRaw = (cols[colBV] ?? '').trim();
    const bvParsed = bvRaw === '' ? Number.NaN : Number.parseFloat(bvRaw);

    if (
      !Number.isFinite(hip) ||
      !Number.isFinite(ra) ||
      !Number.isFinite(dec) ||
      !Number.isFinite(vmag) ||
      ra < 0 ||
      ra > 360 ||
      dec < -90 ||
      dec > 90
    ) {
      skippedInvalid++;
      continue;
    }

    const hasBV = Number.isFinite(bvParsed);
    if (!hasBV) missingBV++;

    const [sx, sy, sz] = eqDegToSceneDir(ra, dec);
    stars.push({
      hip,
      ra,
      dec,
      sx,
      sy,
      sz,
      vmag,
      bv: hasBV ? Math.max(-0.5, Math.min(2.5, bvParsed)) : Number.NaN,
    });

    if (landmarkHips.has(hip)) {
      landmarks.set(landmarkHips.get(hip), { hip, ra, dec, vmag, bv: bvParsed, sx, sy, sz });
    }
  }

  // Sort brightest first so landmark stars are cleanly ordered
  stars.sort((a, b) => a.vmag - b.vmag);

  // Pack tightly into Int16Array (5 Int16 per star = 10 bytes/star, ~50 KB total):
  // [dirX * 32767, dirY * 32767, dirZ * 32767, round(vmag * 1000), hasBV ? round(bv * 1000) : 32767]
  const packed = new Int16Array(stars.length * 5);
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const o = i * 5;
    packed[o] = Math.round(Math.max(-1, Math.min(1, s.sx)) * 32767);
    packed[o + 1] = Math.round(Math.max(-1, Math.min(1, s.sy)) * 32767);
    packed[o + 2] = Math.round(Math.max(-1, Math.min(1, s.sz)) * 32767);
    packed[o + 3] = Math.round(s.vmag * 1000);
    packed[o + 4] = Number.isFinite(s.bv) ? Math.round(s.bv * 1000) : 32767; // 32767 sentinel = missing B-V
  }

  const base64 = Buffer.from(packed.buffer).toString('base64');

  fs.mkdirSync(path.dirname(OUT_TS_PATH), { recursive: true });
  const tsContent = `/**
 * Auto-generated compact ESA Hipparcos Main Catalogue (VizieR I/239/hip_main, Vmag <= 6).
 * Source: ESA 1997 Hipparcos Catalogue via VizieR (references/hipparcos-vmag6.tsv).
 * Coordinates: ICRS J2000 -> J2000 Ecliptic (obliquity 23.4392911 deg) -> Scene axes (xEcl, zEcl, -yEcl).
 * Packing: 5 x Int16 per star (little-endian): [dirX*32767, dirY*32767, dirZ*32767, vmag*1000, bv*1000 (32767=missing)].
 */

export const HIPPARCOS_STAR_COUNT = ${stars.length};
export const HIPPARCOS_BV_MISSING_SENTINEL = 32767;
export const HIPPARCOS_PACKED_BASE64 = '${base64}';

export interface HipparcosDecoded {
  count: number;
  data: Int16Array;
}

export function decodeHipparcosCatalog(): HipparcosDecoded {
  const binary = atob(HIPPARCOS_PACKED_BASE64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return {
    count: HIPPARCOS_STAR_COUNT,
    data: new Int16Array(bytes.buffer),
  };
}
`;
  fs.writeFileSync(OUT_TS_PATH, tsContent, 'utf8');

  console.log(
    `[Hipparcos] Parsed ${stars.length} valid stars (skipped ${skippedInvalid} invalid, ${missingBV} missing B-V). Packed base64: ${(base64.length / 1024).toFixed(1)} KB`
  );
  console.log('[Hipparcos] Landmark stars:');
  for (const [name, s] of landmarks.entries()) {
    console.log(
      `  ${name.padEnd(11)} HIP ${String(s.hip).padEnd(6)} RA=${s.ra.toFixed(3)}° Dec=${s.dec.toFixed(3)}° V=${s.vmag.toFixed(2)} B-V=${Number.isFinite(s.bv) ? s.bv.toFixed(3) : 'N/A'} scene=(${s.sx.toFixed(4)}, ${s.sy.toFixed(4)}, ${s.sz.toFixed(4)})`
    );
  }
  return landmarks;
}

// === 2. Convert NASA SVS 4851 4096x2048 EXR -> Tone-Mapped Browser JPEG ===
function convertNasaExrToJpg() {
  if (!fs.existsSync(EXR_PATH)) {
    throw new Error(`EXR file not found: ${EXR_PATH}`);
  }
  console.log(`[EXR] Loading ${EXR_PATH}...`);
  const buf = fs.readFileSync(EXR_PATH);
  const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

  const loader = new EXRLoader();
  // Decode as FloatType so we get full linear float32 RGB values directly
  loader.setDataType(1015); // THREE.FloatType
  const exr = loader.parse(arrayBuffer);
  const { width, height, data } = exr;
  console.log(`[EXR] Decoded ${width}x${height} (${data.constructor.name}, len=${data.length})`);

  // Inspect linear HDR luminance percentiles to calibrate observatory tone mapping
  const sampleLums = [];
  for (let i = 0; i < width * height; i += 16) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    sampleLums.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
  }
  sampleLums.sort((a, b) => a - b);
  const pct = (p) => sampleLums[Math.min(sampleLums.length - 1, Math.floor(sampleLums.length * p))];
  console.log(
    `[EXR] Linear lum percentiles: p50=${pct(0.5).toFixed(5)} p90=${pct(0.9).toFixed(5)} p99=${pct(0.99).toFixed(5)} p99.9=${pct(0.999).toFixed(5)} max=${pct(1).toFixed(4)}`
  );

  // Convert EXR (bottom-up scanlines in Three.js EXRLoader!) -> top-down sRGB 8-bit RGB buffer
  // Apply photographic soft-shoulder filmic tone mapping preserving dark dust lanes & natural warm Galactic Core
  const rgbBytes = new Uint8Array(width * height * 3);
  const exposure = 1.15;
  const gammaInv = 1 / 2.2;

  for (let y = 0; y < height; y++) {
    // Flip Y so y=0 is North Celestial Pole (+90 deg, top of JPEG) matching NASA preview & WebGL flipY=true
    const srcY = height - 1 - y;
    for (let x = 0; x < width; x++) {
      const si = (srcY * width + x) * 4;
      const di = (y * width + x) * 3;

      let r = Math.max(0, data[si] * exposure);
      let g = Math.max(0, data[si + 1] * exposure);
      let b = Math.max(0, data[si + 2] * exposure);

      // Gentle ACES-like filmic curve that keeps dark dust lanes deep and avoids blowing out Sagittarius core
      const filmic = (v) => (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14);
      r = Math.pow(Math.max(0, Math.min(1, filmic(r))), gammaInv);
      g = Math.pow(Math.max(0, Math.min(1, filmic(g))), gammaInv);
      b = Math.pow(Math.max(0, Math.min(1, filmic(b))), gammaInv);

      rgbBytes[di] = Math.round(r * 255);
      rgbBytes[di + 1] = Math.round(g * 255);
      rgbBytes[di + 2] = Math.round(b * 255);
    }
  }

  fs.mkdirSync(path.dirname(OUT_JPG_PATH), { recursive: true });
  const rawTmp = path.join(path.dirname(EXR_PATH), 'milkyway_4k_rgb.raw');
  fs.writeFileSync(rawTmp, rgbBytes);

  // Encode crisp progressive JPEG with Python Pillow
  execFileSync('py', [
    '-c',
    `from PIL import Image; img = Image.frombytes('RGB', (${width}, ${height}), open(r'${rawTmp}', 'rb').read()); img.save(r'${OUT_JPG_PATH}', 'JPEG', quality=85, optimize=True, progressive=True)`,
  ]);
  fs.unlinkSync(rawTmp);
  const outSize = fs.statSync(OUT_JPG_PATH).size;
  console.log(`[EXR] Saved ${OUT_JPG_PATH} (${(outSize / 1024).toFixed(1)} KB)`);
}

// === 3. Pixel-Level Alignment Verification Against references/starmap_2020_4k_print.jpg ===
function verifyAlignmentAgainstStarmap(landmarks) {
  const starmapPath = path.join(ROOT, 'references', 'starmap_2020_4k_print.jpg');
  const checks = [];
  for (const [name, s] of landmarks.entries()) {
    // Inverse round-trip: Scene (sx, sy, sz) -> Ecliptic -> Equatorial -> NASA UV (center=0h, RA increases left)
    const xEcl = s.sx;
    const yEcl = -s.sz;
    const zEcl = s.sy;
    const xEq = xEcl;
    const yEq = yEcl * COS_EPS - zEcl * SIN_EPS;
    const zEq = yEcl * SIN_EPS + zEcl * COS_EPS;
    const raRad = Math.atan2(yEq, xEq); // [-pi, pi]
    const decRad = Math.asin(Math.max(-1, Math.min(1, zEq)));
    const u = ((0.5 - raRad / (Math.PI * 2)) % 1 + 1) % 1;
    const vWebGL = 0.5 + decRad / Math.PI; // 1 = top (+90), 0 = bottom (-90)
    const imgYFrac = 1 - vWebGL; // 0 = top of JPEG
    checks.push({ name, u, imgYFrac });
  }

  const pyScript = `
from PIL import Image
import json, sys
img = Image.open(r'${starmapPath}').convert('RGB')
w, h = img.size
px = img.load()
checks = json.loads(sys.argv[1])
for c in checks:
    cx = int(round(c['u'] * (w - 1)))
    cy = int(round(c['imgYFrac'] * (h - 1)))
    # Check peak brightness in 5x5 neighborhood vs 25x25 background median
    peak = 0
    best = (0, 0)
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            xx = (cx + dx) % w
            yy = max(0, min(h - 1, cy + dy))
            r, g, b = px[xx, yy]
            lum = 0.299*r + 0.587*g + 0.114*b
            if lum > peak:
                peak = lum
                best = (dx, dy)
    print(f"  {c['name']:11s} -> pixel=({cx:4d},{cy:3d}) peakLum={peak:5.1f} offset=({best[0]:+d},{best[1]:+d})")
`;
  console.log('[Verify] Checking Hipparcos landmark round-trip alignment on references/starmap_2020_4k_print.jpg:');
  const out = execFileSync('py', ['-c', pyScript, JSON.stringify(checks)], { encoding: 'utf8' });
  console.log(out.trimEnd());
}

const landmarks = buildHipparcosCatalog();
convertNasaExrToJpg();
verifyAlignmentAgainstStarmap(landmarks);
