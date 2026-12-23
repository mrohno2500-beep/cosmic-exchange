/**
 * The house keeps sidereal time, so its clock and calendar are worked out from
 * the sky rather than invented. Low-precision formulas from the Astronomical
 * Almanac: good to about a second and a hundredth of a degree.
 */
const rad = Math.PI / 180;
const wrap = (deg: number) => ((deg % 360) + 360) % 360;

/** Days since noon on 1 January 2000. */
const epochDays = (date: Date) => date.getTime() / 86400000 + 2440587.5 - 2451545;

/** Greenwich mean sidereal time, as hours, minutes and seconds. */
export function siderealTime(date = new Date()) {
  const hours = wrap(280.46061837 + 360.98564736629 * epochDays(date)) / 15;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  const s = Math.floor(((hours - h) * 60 - m) * 60);
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

/** The Sun's ecliptic longitude, in degrees. */
function sunLongitude(date: Date) {
  const n = epochDays(date);
  const g = wrap(357.528 + 0.9856003 * n) * rad;
  return wrap(280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
}

/** Where the Sun's path enters each constellation (IAU boundaries, J2000 longitudes). */
const PATH: [number, string][] = [
  [28.7, 'Aries'], [53.4, 'Taurus'], [90.1, 'Gemini'], [117.9, 'Cancer'], [138, 'Leo'], [173.8, 'Virgo'],
  [217.8, 'Libra'], [241, 'Scorpius'], [247.6, 'Ophiuchus'], [266.2, 'Sagittarius'], [299.6, 'Capricornus'],
  [327.5, 'Aquarius'], [351.6, 'Pisces'],
];

/** The constellation facing away from the Sun, which stands highest at midnight. */
export function midnightConstellation(date: Date) {
  const facing = wrap(sunLongitude(date) + 180);
  let name = 'Pisces';
  for (const [start, constellation] of PATH) if (facing >= start) name = constellation;
  return name;
}

/* ---------- The calendar ring: one turn is one year of 365 days ---------- */

export const MONTHS = [
  { name: 'January', days: 31 }, { name: 'February', days: 28 }, { name: 'March', days: 31 },
  { name: 'April', days: 30 }, { name: 'May', days: 31 }, { name: 'June', days: 30 },
  { name: 'July', days: 31 }, { name: 'August', days: 31 }, { name: 'September', days: 30 },
  { name: 'October', days: 31 }, { name: 'November', days: 30 }, { name: 'December', days: 31 },
];
export const YEAR = 365;

/** Position on the ring, in turns since year 0. The fraction is the day of the year. */
export function dateToTurns(date: Date) {
  let day = Math.min(date.getDate(), MONTHS[date.getMonth()].days) - 1;
  for (let m = 0; m < date.getMonth(); m++) day += MONTHS[m].days;
  return date.getFullYear() + (day + 0.5) / YEAR;
}

export function turnsToDate(turns: number) {
  const year = Math.floor(turns);
  let day = Math.min(YEAR - 1, Math.floor((turns - year) * YEAR));
  let month = 0;
  while (day >= MONTHS[month].days) day -= MONTHS[month++].days;
  return new Date(year, month, day + 1);
}
