import { DEG2RAD, J2000_JD } from './constants';
import type { Vec3 } from './ephemeris';

// J2000 right ascension and declination of the pole, prime meridian and
// mean daily motion (degrees). NAIF pck00011.tpc, constant and linear
// terms only. Nutation, precession, UT1 and differential rotation are omitted.
const elements: Record<string, [number, number, number, number]> = {
  sun:     [286.13,      63.87,     84.176,      14.18440],
  mercury: [281.0103,    61.4155,  329.5988,      6.1385108],
  venus:   [272.76,      67.16,    160.20,       -1.4813688],
  earth:   [0,           90,       190.147,     360.9856235],
  mars:    [317.269202,  54.432516,176.049863,  350.891982443297],
  jupiter: [268.056595,  64.495303,284.95,      870.536],
  saturn:  [40.589,      83.537,    38.90,      810.7939024],
  uranus:  [257.311,    -15.175,   203.81,     -501.1600928],
  neptune: [299.36,      43.46,    249.978,     541.1397757],
  pluto:   [132.993,     -6.163,   302.695,      56.3625225],
};

const obliquity = 23.4392911 * DEG2RAD;
function equatorialVector(ra: number, dec: number): Vec3 {
  const x = Math.cos(ra) * Math.cos(dec);
  const y = Math.sin(ra) * Math.cos(dec);
  const z = Math.sin(dec);
  return {
    x,
    y: z * Math.cos(obliquity) - y * Math.sin(obliquity),
    z: -y * Math.cos(obliquity) - z * Math.sin(obliquity),
  };
}

export function equatorialFrame(id: string) {
  const orientation = elements[id];
  if (!orientation) return null;
  const [ra, dec] = orientation;
  return {
    pole: equatorialVector(ra * DEG2RAD, dec * DEG2RAD),
    node: equatorialVector((ra + 90) * DEG2RAD, 0),
  };
}

export function rotationAtEpoch(id: string, jd: number): number | undefined {
  const orientation = elements[id];
  if (!orientation) return undefined;
  return ((orientation[2] + orientation[3] * (jd - J2000_JD)) % 360) * DEG2RAD;
}
