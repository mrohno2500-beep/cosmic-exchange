export interface Quality {
  /** Upper bound for device pixels per CSS pixel, and for pixels drawn in all. */
  dpr: number;
  pixels: number;
  /** Nebula pixels per CSS pixel (it is soft, so few are needed), and ray-march steps. */
  nebula: number;
  steps: number;
  volume: number;
  /** Gold threads, and points along each. */
  threads: number;
  points: number;
  stars: number;
  /** Side of the dust simulation: 224 means 50,176 grains. */
  dust: number;
  /** Draw the second, lensed image of the rosette. */
  echo: boolean;
}

export const tiers: Record<'high' | 'medium' | 'low', Quality> = {
  high: { dpr: 2, pixels: 5.2e6, nebula: 0.44, steps: 44, volume: 64, threads: 220, points: 800, stars: 7000, dust: 224, echo: true },
  medium: { dpr: 1.6, pixels: 3e6, nebula: 0.36, steps: 34, volume: 64, threads: 184, points: 600, stars: 5000, dust: 160, echo: true },
  low: { dpr: 1.5, pixels: 1.5e6, nebula: 0.42, steps: 26, volume: 48, threads: 136, points: 400, stars: 2600, dust: 96, echo: false },
};

/** Graphics built into the processor: fine at a moderate resolution, not at full. */
const INTEGRATED = /Intel(?!.*Arc)|Radeon\(TM\) Graphics|Radeon Graphics|Vega \d+ Graphics|Mali|Adreno|PowerVR/i;

function graphicsCard(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** A first guess, so the entrance is smooth; the governor corrects it while running. */
export function pickTier(gl: WebGLRenderingContext | WebGL2RenderingContext): keyof typeof tiers {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 700;
  if (coarse && small) return 'low';
  if (coarse || (navigator.hardwareConcurrency ?? 8) <= 4 || INTEGRATED.test(graphicsCard(gl))) return 'medium';
  return 'high';
}
