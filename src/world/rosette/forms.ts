/**
 * Every shape the rosette can take, as a family of curves.
 *
 * A form answers one question: where is point `u` (0 to 1) of thread `i`, in
 * cylindrical coordinates about the house's axis? Radius, angle (unwrapped, so
 * a thread that winds seven times really turns through 14π), height, and how
 * brightly that point is lit. Because all forms share these coordinates, any
 * one of them can be re-woven into any other.
 */
export const STRIDE = 4;

const TAU = Math.PI * 2;
const AWAY = -Math.PI / 2; // the direction that faces away from the camera in the rooms

export interface Point {
  r: number;
  a: number;
  y: number;
  gain: number;
}

export type Curve = (point: Point, i: number, u: number, count: number) => void;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Threads fall into three concentric bands, like the rings of an engraved rosette. */
export function band(i: number, count: number) {
  const inner = Math.round(count * 0.2);
  const main = Math.round(count * 0.53);
  if (i < inner) return { ring: 0 as const, j: i, n: inner };
  if (i < inner + main) return { ring: 1 as const, j: i - inner, n: main };
  return { ring: 2 as const, j: i - inner - main, n: count - inner - main };
}

/** Writes a Cartesian point of the plane as an unwrapped angle near `around`. */
function polar(p: Point, x: number, z: number, around: number) {
  p.r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  p.a = a + TAU * Math.round((around - a) / TAU);
}

/* ---------- Lace: the rosette itself ---------- */

export interface Lace {
  /** Mean radius, radial swing and height of the weave. */
  radius: number;
  swing: number;
  height: number;
  /** Swings and turns in one closed thread. */
  petals: number;
  turns: number;
  /** Scalloped outline: how many lobes, how deep. */
  lobes?: number;
  depth?: number;
  gain?: number;
}

/** A torus knot pressed flat: seen from above, the very curve engraved on banknotes. */
function lace(p: Point, l: Lace, j: number, n: number, u: number) {
  const t = TAU * u;
  p.a = l.turns * t + (TAU * j) / n;
  const lobe = 1 + (l.depth ?? 0) * Math.cos((l.lobes ?? 0) * p.a);
  p.r = l.radius + l.swing * lobe * Math.cos(l.petals * t);
  p.y = l.height * Math.sin(l.petals * t);
  p.gain = l.gain ?? 1;
}

export const laced =
  (bands: readonly [Lace, Lace, Lace]): Curve =>
  (p, i, u, count) => {
    const { ring, j, n } = band(i, count);
    lace(p, bands[ring], j, n, u);
  };

/** Arrival: a woven disc around the void, tight and bright inside, open lace outside. */
const rosette = laced([
  { radius: 2.72, swing: 0.8, height: 0.06, petals: 7, turns: 2, gain: 1.15 },
  { radius: 5.2, swing: 1.75, height: 0.16, petals: 5, turns: 2, lobes: 12, depth: 0.12 },
  { radius: 7.6, swing: 0.5, height: 0.06, petals: 9, turns: 2, lobes: 12, depth: 0.45, gain: 0.8 },
]);

/** The hammer: the same weave drawn wider and calmer, so a wave can be read crossing it. */
const field = laced([
  { radius: 2.55, swing: 0.95, height: 0.02, petals: 9, turns: 2, gain: 0.9 },
  { radius: 6.2, swing: 3.1, height: 0.05, petals: 7, turns: 2, gain: 0.9 },
  { radius: 11.4, swing: 2.2, height: 0.05, petals: 11, turns: 3, gain: 0.7 },
]);

/** The seal at the foot of the page. */
const seal = laced([
  { radius: 2.2, swing: 0.5, height: 0.02, petals: 7, turns: 2, gain: 1 },
  { radius: 4.35, swing: 1.65, height: 0.04, petals: 8, turns: 3 },
  { radius: 6.5, swing: 0.4, height: 0.02, petals: 24, turns: 1, gain: 1.1 },
]);

/* ---------- Rooms ---------- */

/** The last threads of every room draw the ring on the floor that keeps the place. */
const KEPT = 4;
function kept(p: Point, i: number, u: number, count: number, floor: number) {
  const k = count - 1 - i;
  if (k >= KEPT) return false;
  p.r = 1.15 + k * 0.05 + (k === 3 ? 0.35 : 0);
  p.a = TAU * u + k;
  p.y = floor;
  p.gain = 1.5;
  return true;
}

/** Saleroom: tiers in the round, open towards us like a theatre. */
const saleroom: Curve = (p, i, u, count) => {
  if (kept(p, i, u, count, -2.6)) return;
  const n = count - KEPT;
  const TIERS = 17;
  const LINES = Math.floor(n / TIERS);
  const tier = i % TIERS;
  const line = Math.min(LINES - 1, Math.floor(i / TIERS));
  // Each step is drawn as its edge, a few lines down the riser and a few across the seat.
  const riser = Math.ceil(LINES * 0.4);
  const down = line <= riser ? line / riser : 0;
  const back = line > riser ? (line - riser) / (LINES - riser) : 0;
  const sweep = 2.5 - tier * 0.012;
  p.r = 3.5 + 0.47 * (tier + back);
  p.y = -2.6 + 0.33 * (tier + 1 - down);
  p.a = AWAY + lerp(-sweep, sweep, u);
  p.gain = line === 0 ? 2.5 : 0.42;
};

/** Rotunda: a dome of ribs that climb both ways round and meet at one round opening. */
const rotunda: Curve = (p, i, u, count) => {
  if (kept(p, i, u, count, -3.4)) return;
  const n = count - KEPT;
  const R = 8.2;
  const rings = 6;
  if (i < rings) {
    // Two rings on the floor, and four around the opening.
    const top = i > 1;
    p.r = top ? 1.62 - (i - 2) * 0.07 : R + i * 0.16;
    p.a = TAU * u;
    p.y = top ? -3.4 + 8.05 : -3.4;
    p.gain = 1.5;
    return;
  }
  const j = i - rings;
  const m = n - rings;
  const side = j % 2 ? 1 : -1;
  const climb = lerp(0, 1.372, u);
  p.a = (TAU * j) / m + side * 1.25 * Math.pow(u, 1.25);
  p.r = R * Math.cos(climb);
  p.y = -3.4 + R * Math.sin(climb);
  p.gain = 0.62 + 0.5 * u;
};

/** Nave: pointed arches marching away; the axis of the house laid on its side. */
const nave: Curve = (p, i, u, count) => {
  if (kept(p, i, u, count, 0)) {
    // The floor ring stands in the house's own axes here, so turn it by hand.
    const x = p.r * Math.cos(p.a);
    const z = p.r * Math.sin(p.a);
    polar(p, x, 2.9, Math.PI / 2);
    p.y = z;
    return;
  }
  const n = count - KEPT;
  const beams = Math.round(n * 0.2);
  const half = 3.7;
  const legs = 2.9;
  const crown = 4.9;
  /** One arch, foot to foot; `s` from -1 to 1. Up is -z before the house is laid down. */
  const arch = (s: number) => {
    const k = Math.abs(s);
    const foot = 0.36;
    if (k > 1 - foot) return [Math.sign(s) * half, lerp(0, legs, (k - 1 + foot) / foot)] as const;
    const c = k / (1 - foot);
    const lift = Math.pow(1 - Math.pow(c, 1.55), 0.62);
    return [Math.sign(s) * half * Math.pow(c, 0.92), -crown * lift] as const;
  };
  if (i < beams) {
    const [x, z] = arch(lerp(-1, 1, i / (beams - 1)));
    polar(p, x, z, z > 0 && x < 0 ? Math.PI : z > 0 ? 0 : -Math.PI / 2);
    p.y = lerp(9, -52, u);
    p.gain = 0.6;
    return;
  }
  const j = i - beams;
  const m = n - beams;
  const RIBS = 22;
  const rib = Math.floor((j / m) * RIBS);
  const strand = (j / m) * RIBS - rib;
  const [x, z] = arch(lerp(-1, 1, u));
  const grow = 1 + (strand - 0.5) * 0.09;
  polar(p, x * grow, z * grow, -Math.PI / 2);
  p.y = 7.5 - rib * 2.7 - strand * 0.42;
  p.gain = 1.5;
};

/** Cabinet: a cube of air, drawn as a stack of level lines. */
const cabinet: Curve = (p, i, u, count) => {
  if (kept(p, i, u, count, -2.55)) return;
  const n = count - KEPT;
  const half = 2.75;
  const inner = i % 5 === 0;
  const a = TAU * u + Math.PI / 4;
  const N = 9;
  const size = inner ? half * 0.94 : half;
  p.a = a;
  p.r = size / Math.pow(Math.pow(Math.abs(Math.cos(a)), N) + Math.pow(Math.abs(Math.sin(a)), N), 1 / N);
  p.y = lerp(-half, half, i / (n - 1));
  const edge = Math.abs(i / (n - 1) - 0.5) * 2;
  p.gain = 0.62 + 0.75 * Math.pow(edge, 12);
};

/** Veil: two sets of perfectly straight lines that together look curved. */
const veil: Curve = (p, i, u, count) => {
  if (kept(p, i, u, count, -5.2)) return;
  const n = count - KEPT;
  const R = 4.9;
  const start = (TAU * i) / n;
  const turn = (i % 2 ? 1 : -1) * 2.28;
  const v = lerp(-1, 1, u);
  const x = lerp(Math.cos(start), Math.cos(start + turn), u) * R;
  const z = lerp(Math.sin(start), Math.sin(start + turn), u) * R;
  polar(p, x, z, start + turn * u);
  p.y = v * 6.4;
  p.gain = 0.55 + 0.7 * Math.exp(-v * v * 2.5);
};

/* ---------- Calendar ---------- */

/** An astrolabe's plate: nested circles of equal height above the horizon, cut by the rim. */
const astrolabe: Curve = (p, i, u, count) => {
  const { ring, j, n } = band(i, count);
  const RIM = 7.5;
  const t = TAU * u;
  if (ring === 1) {
    const latitude = 0.68;
    const h = lerp(-0.12, 1.42, j / (n - 1));
    const k = 4.35 / (Math.sin(latitude) + Math.sin(h));
    const x = k * Math.cos(h) * Math.sin(t);
    const z = k * Math.cos(latitude) - k * Math.cos(h) * Math.cos(t);
    polar(p, x, z, Math.PI / 2);
    const over = p.r > RIM;
    p.r = Math.min(p.r, RIM);
    p.y = 0;
    p.gain = over ? 0.25 : j % 10 === 0 ? 1.3 : 0.62;
    return;
  }
  if (ring === 0) {
    lace(p, { radius: 1.95, swing: 0.42, height: 0.01, petals: 7, turns: 1, gain: 0.8 }, j, n, u);
    return;
  }
  lace(p, { radius: 7.72, swing: 0.2, height: 0.01, petals: 24, turns: 1, gain: 1 }, j, n, u);
};

/* ---------- Signature ---------- */

/** Small string hash, spread into independent numbers between 0 and 1. */
export function digits(text: string) {
  let h = 2166136261;
  for (const c of text.trim().toLowerCase()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Pairs of petals and turns that share no factor, so every thread closes on itself once. */
const KNOTS = [[5, 2], [5, 3], [7, 2], [7, 3], [8, 3], [9, 2], [10, 3], [11, 2], [11, 3], [13, 2], [13, 3], [14, 3]] as const;

/** A name, as a rosette. The same name always gives the same curve. */
export function signature(name: string): Curve {
  const next = digits(name || 'the cosmic exchange');
  const knot = () => KNOTS[Math.floor(next() * KNOTS.length)];
  const [p0, t0] = knot();
  const [p1, t1] = knot();
  const [p2, t2] = knot();
  const waist = 2.1 + next() * 0.9;
  const reach = 5.1 + next() * 1.1;
  const lobes = 5 + Math.floor(next() * 11);
  return laced([
    { radius: waist, swing: 0.35 + next() * 0.6, height: 0.04, petals: p0, turns: Math.min(t0, 2) === t0 ? t0 : 1, gain: 1.05 },
    { radius: (waist + reach) / 2, swing: (reach - waist) * (0.36 + next() * 0.24), height: 0.1, petals: p1, turns: t1, lobes, depth: next() * 0.3 },
    { radius: reach + 0.75, swing: 0.3 + next() * 0.45, height: 0.04, petals: p2, turns: t2, lobes: lobes * 2, depth: 0.15 + next() * 0.45, gain: 0.85 },
  ]);
}

export const forms = { rosette, saleroom, rotunda, nave, cabinet, veil, astrolabe, field, seal } satisfies Record<string, Curve>;
export type FormId = keyof typeof forms;

/** Evaluates a curve for every thread into the layout the data textures use. */
export function trace(curve: Curve, count: number, points: number) {
  const out = new Float32Array(count * points * STRIDE);
  const p: Point = { r: 0, a: 0, y: 0, gain: 1 };
  let o = 0;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < points; k++) {
      curve(p, i, k / (points - 1), count);
      out[o++] = p.r;
      out[o++] = p.a;
      out[o++] = p.y;
      out[o++] = p.gain;
    }
  }
  return out;
}
