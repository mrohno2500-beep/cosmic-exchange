import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';
import { STRIDE } from './forms';

const STAGGER = 0.75; // seconds between the first thread leaving and the last
const STIFFNESS = 9.5;

function table(count: number, points: number) {
  const texture = new DataTexture(new Float32Array(count * points * STRIDE), points, count, RGBAFormat, FloatType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Holds the form the threads are leaving and the one they are becoming.
 * Each thread travels on its own critically damped spring, so the weave runs
 * around the rosette rather than cross-fading, and can be redirected mid-way.
 */
export class Loom {
  readonly from: DataTexture;
  readonly to: DataTexture;
  readonly morph: Float32Array;
  private readonly speed: Float32Array;
  private readonly delay: Float32Array;
  private clock = 1e3;
  settled = true;

  constructor(readonly count: number, readonly points: number) {
    this.from = table(count, points);
    this.to = table(count, points);
    this.morph = new Float32Array(count).fill(1);
    this.speed = new Float32Array(count);
    this.delay = Float32Array.from({ length: count }, (_, i) => (((i * 0.61803398875) % 1) * 0.35 + (i / count) * 0.65) * STAGGER);
  }

  private data(texture: DataTexture) {
    return texture.image.data as Float32Array;
  }

  /** Shows a form at once, with no transition. */
  set(form: Float32Array) {
    this.data(this.from).set(form);
    this.data(this.to).set(form);
    this.from.needsUpdate = this.to.needsUpdate = true;
    this.morph.fill(1);
    this.speed.fill(0);
    this.settled = true;
  }

  /** Starts re-weaving from wherever the threads are now. */
  weave(form: Float32Array) {
    const from = this.data(this.from);
    const to = this.data(this.to);
    const row = this.points * STRIDE;
    for (let i = 0; i < this.count; i++) {
      const m = this.morph[i];
      for (let o = i * row, end = o + row; o < end; o++) from[o] += (to[o] - from[o]) * m;
    }
    to.set(form);
    this.from.needsUpdate = this.to.needsUpdate = true;
    this.morph.fill(0);
    this.speed.fill(0);
    this.clock = 0;
    this.settled = false;
  }

  update(dt: number) {
    if (this.settled) return;
    this.clock += dt;
    let rest = true;
    for (let i = 0; i < this.count; i++) {
      if (this.clock < this.delay[i]) {
        rest = false;
        continue;
      }
      // Semi-implicit critically damped spring towards 1.
      const x = this.morph[i] - 1;
      this.speed[i] += (-STIFFNESS * x - 2 * Math.sqrt(STIFFNESS) * this.speed[i]) * dt;
      this.morph[i] += this.speed[i] * dt;
      if (Math.abs(x) > 1e-3) rest = false;
    }
    if (rest) {
      this.morph.fill(1);
      this.settled = true;
    }
  }

  dispose() {
    this.from.dispose();
    this.to.dispose();
  }
}
