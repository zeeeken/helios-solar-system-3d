/**
 * Astronomical & physical constants in natural solar-system units:
 * - Distance: AU (Astronomical Unit)
 * - Time: Julian Day (86,400 SI seconds)
 * - Mass: Solar Mass (M_sun)
 */

// Gaussian gravitational constant k = 0.01720209895 AU^(3/2) / (M_sun^(1/2) * day)
export const GAUSS_K = 0.01720209895;
export const G_ASTRO = GAUSS_K * GAUSS_K; // ~2.959122082855911e-4 AU^3 / (M_sun * day^2)

// Exact IAU 2012 Astronomical Unit in kilometers & meters
export const AU_IN_KM = 149_597_870.7;
export const AU_IN_M = 149_597_870_700;

// Time conversions
export const DAY_IN_SECONDS = 86_400;
export const JULIAN_YEAR_DAYS = 365.25;

// Mass conversions
export const SOLAR_MASS_KG = 1.98847e30;
export const EARTH_MASS_KG = 5.97219e24;
export const EARTH_MASS_SOLAR = EARTH_MASS_KG / SOLAR_MASS_KG;

// Speed of light in AU / day (exact from c = 299,792.458 km/s)
export const C_KMS = 299_792.458;
export const C_AU_PER_DAY = (C_KMS * DAY_IN_SECONDS) / AU_IN_KM; // ~173.14463267424 AU/d
export const C_AU_PER_DAY_SQ = C_AU_PER_DAY * C_AU_PER_DAY;

// Velocity & acceleration conversion factors
export const AU_PER_DAY_TO_KMS = AU_IN_KM / DAY_IN_SECONDS; // ~1731.4568368 km/s
export const AU_PER_DAY2_TO_MS2 = AU_IN_M / (DAY_IN_SECONDS * DAY_IN_SECONDS); // ~0.0200400097 m/s^2
export const ENERGY_ASTRO_TO_JOULES =
  SOLAR_MASS_KG * (AU_IN_M / DAY_IN_SECONDS) * (AU_IN_M / DAY_IN_SECONDS);

// Reference Epochs
export const J2000_JD = 2451545.0; // 2000-01-01 12:00:00 TT
// Exact 1P/Halley 2061 perihelion Tp from NASA/JPL Horizons (JPL#75, DE441): 2061-07-28 17:17 TDB
export const HALLEY_2061_JD = 2474034.220125;
export const HALLEY_2061_JUMP_LEAD_DAYS = 35;

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;
export const TWO_PI = Math.PI * 2;

// Obliquity of the Galactic Plane relative to Ecliptic (~60.2 deg)
export const GALACTIC_INCLINATION_RAD = 60.2 * DEG2RAD;

export function dateToJulianDate(date: Date): number {
  return date.getTime() / 86_400_000 + 2440587.5;
}

export function julianDateToDate(jd: number): Date {
  return new Date((jd - 2440587.5) * 86_400_000);
}

export function formatJulianDate(jd: number): { isoDate: string; yearFrac: string; jdText: string } {
  const d = julianDateToDate(jd);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hours = String(d.getUTCHours()).padStart(2, '0');
  const mins = String(d.getUTCMinutes()).padStart(2, '0');
  const yearFrac = (2000.0 + (jd - J2000_JD) / JULIAN_YEAR_DAYS).toFixed(2);
  return {
    isoDate: `${year}-${month}-${day} ${hours}:${mins} UTC`,
    yearFrac,
    jdText: `JD ${jd.toFixed(2)}`,
  };
}
