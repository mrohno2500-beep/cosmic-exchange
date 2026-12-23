import type { Quality } from './quality';

/** Share of full resolution at each step down. */
const LADDER = [1, 0.86, 0.72, 0.6, 0.5];
const SLOW = 1 / 46;
const FAST = 1 / 57;
const HOPELESS = 1 / 13;

/**
 * Watches real frame times and trades resolution for smoothness. It steps down
 * quickly, and tries a step back up once things have been easy for a while.
 */
export class Governor {
  private level = 0;
  /** After a step down, climbing back past this level is not tried again. */
  private ceiling = 0;
  private samples: number[] = [];
  private easy = 0;
  private strikes = 0;
  private warmup = 45;

  constructor(private readonly quality: Quality) {}

  /** Device pixels per CSS pixel to draw with, for a page of this size. */
  dpr(width: number, height: number) {
    const budget = Math.sqrt(this.quality.pixels / Math.max(1, width * height));
    return Math.max(0.6, Math.min(devicePixelRatio, this.quality.dpr, budget) * LADDER[this.level]);
  }

  /** Nebula pixels per CSS pixel. */
  get nebula() {
    return this.quality.nebula * Math.sqrt(LADDER[this.level]);
  }

  /** True once even the lowest resolution cannot keep up. */
  get beaten() {
    return this.strikes >= 3;
  }

  sample(dt: number) {
    if (dt > 0.4) {
      this.warmup = 20; // the tab was hidden, or something else hung: start again
      this.samples.length = 0;
      return;
    }
    if (this.warmup-- > 0) return;
    this.samples.push(dt);
    if (this.samples.length < 48) return;
    const middle = this.samples.sort((a, b) => a - b)[24];
    this.samples.length = 0;
    if (middle > SLOW) {
      this.easy = 0;
      if (this.level < LADDER.length - 1) {
        this.ceiling = this.level + 1;
        this.level += middle > 1 / 28 && this.level < LADDER.length - 2 ? 2 : 1;
        this.warmup = 10;
      } else this.strikes = middle > HOPELESS ? this.strikes + 1 : 0;
    } else if (middle < FAST && this.level > this.ceiling && ++this.easy > 6) {
      this.level--;
      this.easy = 0;
      this.warmup = 10;
    }
  }
}
