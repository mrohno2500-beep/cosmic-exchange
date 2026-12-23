import type { RoomId } from '@/content/rooms';
import type { FormId } from '../rosette/forms';

export type ShotId = 'arrival' | 'gravity' | 'emblem' | RoomId | 'calendar' | 'hammer' | 'paddle' | 'close';

/**
 * One framed view of the world. Everything numeric is interpolated between
 * neighbouring shots as the page scrolls; the form is re-woven on arrival.
 */
export interface Shot {
  form: FormId | 'signature';
  /** Camera on a sphere around `target`, in degrees and units. */
  azimuth: number;
  elevation: number;
  distance: number;
  target: number;
  fov: number;
  roll: number;
  /** Where the centre sits in the frame (-1 to 1), on wide and on tall screens. */
  shift: [number, number];
  tall: [number, number];
  /** Extra distance on tall screens, and how far the frame sinks on short, wide ones. */
  back: number;
  sink: number;
  /** How fully the camera steps back in squarish windows (0 to 1), so a shape beside words keeps to its own side. */
  hold: number;
  /** Rosette: tilt of its axis (degrees), and how it turns. */
  tilt: number;
  spin: number;
  heading: number | null;
  mass: number;
  fire: number;
  sheet: number;
  beam: number;
  floor: number;
  nebula: number;
  drift: number;
  aperture: number;
  /** Threads: line weight, brightness, and how much orbital motion brightens them. */
  weight: number;
  light: number;
  beaming: number;
  bezel: number;
  /** Darkened side of the frame, where the words sit: direction, amount, softness. */
  scrim: [number, number, number, number];
  exposure: number;
  /** Dust: orbit, spread, flatness, amount. */
  dust: [number, number, number, number];
}

const base: Shot = {
  form: 'rosette',
  azimuth: 0,
  elevation: 10,
  distance: 14,
  target: 0,
  fov: 38,
  roll: 0,
  shift: [0.3, 0],
  tall: [0, 0.3],
  back: 1.45,
  sink: 0,
  hold: 0,
  tilt: 0,
  spin: 1.1,
  heading: null,
  mass: 0.5,
  fire: 1,
  sheet: 0.2,
  beam: 0,
  floor: -2.6,
  nebula: 0.62,
  drift: 0,
  aperture: 5,
  weight: 1,
  light: 0.55,
  beaming: 1,
  bezel: 0,
  scrim: [-1, 0, 0.4, 0.9],
  exposure: 1.15,
  dust: [1, 10, 0.07, 0.55],
};

const room: Partial<Shot> = {
  mass: 0,
  fire: 0.55,
  sheet: 0,
  beam: 1.5,
  light: 0.78,
  spin: 0,
  heading: 0,
  beaming: 0,
  shift: [0.1, 0.02],
  tall: [0, 0.4],
  scrim: [-1, 0, 0.62, 0.75],
  back: 1.5,
  hold: 0.6,
  aperture: 3,
  dust: [0.12, 7, 1, 0.9],
};

export const score: Record<ShotId, Shot> = {
  arrival: { ...base, azimuth: 14, elevation: 5, distance: 13.4, aperture: 2.4, shift: [0.4, -0.3], tall: [0.06, 0.3], back: 1.55, sink: 0.13, scrim: [-0.8, 0.5, 0.42, 0.9] },
  gravity: { ...base, azimuth: 58, elevation: 6.5, distance: 8.6, shift: [0.64, -0.38], tall: [0.1, 0.36], back: 1.5, sink: 0.08, spin: 2.2, aperture: 3.6, scrim: [-0.7, 0.7, 0.5, 0.9] },
  emblem: { ...base, azimuth: 96, elevation: 76, distance: 21.5, shift: [0.44, 0], tall: [0, 0.5], back: 1.66, hold: 1, fire: 0.5, sheet: 0.04, aperture: 2, light: 0.66, beaming: 0.35, scrim: [-1, 0, 0.45, 0.8], dust: [1, 10, 0.08, 0.45] },
  saleroom: { ...base, ...room, form: 'saleroom', azimuth: 0, elevation: 33, distance: 19.5, target: -0.9, fov: 40 },
  rotunda: { ...base, ...room, form: 'rotunda', azimuth: 24, elevation: 15, distance: 25, target: 0.3, floor: -3.4, spin: 2, heading: null },
  nave: { ...base, ...room, form: 'nave', azimuth: 6, elevation: 1.5, distance: 11.5, target: -0.5, fov: 47, tilt: 90, floor: -2.9, beam: 1.2 },
  cabinet: { ...base, ...room, form: 'cabinet', azimuth: 33, elevation: 17, distance: 16.5, target: -0.1, floor: -2.55 },
  veil: { ...base, ...room, form: 'veil', azimuth: 0, elevation: 3, distance: 19, target: -0.1, floor: -5.2, spin: 2.6, heading: null },
  calendar: { ...base, form: 'astrolabe', azimuth: 0, elevation: 79, distance: 21, shift: [0.7, -0.02], tall: [0, -1.2], back: 1.3, hold: 1, mass: 0.2, fire: 0.75, sheet: 0, spin: 0, heading: 0, beaming: 0, bezel: 1, aperture: 1.5, scrim: [-1, 0, 0.5, 0.8], dust: [0.5, 8, 0.1, 0.35] },
  hammer: { ...base, form: 'field', azimuth: -8, elevation: 11, distance: 25, shift: [0, 0.34], tall: [0, 0.36], back: 1.35, mass: 0.42, sheet: 0.12, aperture: 3, scrim: [0, -1, 0.74, 0.62], dust: [1, 14, 0.09, 0.9] },
  paddle: { ...base, form: 'signature', azimuth: -20, elevation: 68, distance: 21, shift: [0.42, 0], tall: [0, 0.54], back: 1.7, hold: 1, mass: 0.32, fire: 0.32, sheet: 0.03, spin: 1.6, aperture: 2, light: 0.52, beaming: 0.3, scrim: [-1, 0, 0.5, 0.85], dust: [0.8, 9, 0.08, 0.4] },
  close: { ...base, form: 'seal', azimuth: -52, elevation: 64, distance: 45, shift: [0, 0.5], tall: [0, 0.56], back: 1.3, nebula: 0.8, mass: 0.4, sheet: 0.03, beaming: 0.3, aperture: 2, scrim: [0, -1, 0.66, 0.8] },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const fields = Object.keys(base) as (keyof Shot)[];

/** Blends two shots field by field into `out`. Forms and headings are the director's business. */
export function mixShots(out: Shot, a: Shot, b: Shot, t: number) {
  for (const key of fields) {
    const x = a[key];
    const y = b[key];
    if (typeof x === 'number' && typeof y === 'number') (out[key] as number) = lerp(x, y, t);
    else if (Array.isArray(x) && Array.isArray(y)) {
      const o = out[key] as number[];
      for (let i = 0; i < x.length; i++) o[i] = lerp(x[i], y[i], t);
    }
  }
  return out;
}

export const blankShot = (): Shot => structuredClone(score.arrival);

/* ---------- Where the page is ---------- */

interface Mark {
  id: ShotId;
  /** Scroll position at which this shot is exactly framed. */
  at: number;
}

let marks: Mark[] = [];

/** Measures every element that names a shot (`data-shot`). Call after layout changes. */
export function measureMarks() {
  const half = innerHeight / 2;
  const end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  marks = [...document.querySelectorAll<HTMLElement>('[data-shot]')]
    .map((el) => {
      const box = el.getBoundingClientRect();
      const middle = box.top + scrollY + box.height / 2 - half;
      return { id: el.dataset.shot as ShotId, at: Math.min(end, Math.max(0, middle)) };
    })
    .sort((a, b) => a.at - b.at);
  return marks;
}

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** The two shots on either side of a scroll position, and how far between them we are. */
export function locate(y: number): { from: ShotId; to: ShotId; t: number } {
  if (!marks.length) return { from: 'arrival', to: 'arrival', t: 0 };
  let k = 0;
  while (k < marks.length - 1 && y > marks[k + 1].at) k++;
  const a = marks[k];
  const b = marks[Math.min(k + 1, marks.length - 1)];
  if (a === b || y <= a.at) return { from: a.id, to: a.id, t: 0 };
  const raw = (y - a.at) / Math.max(1, b.at - a.at);
  // Hold each framing for a while; travel in between.
  return { from: a.id, to: b.id, t: ease(Math.min(1, Math.max(0, (raw - 0.16) / 0.68))) };
}
