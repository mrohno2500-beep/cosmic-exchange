import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from 'three';
import { MONTHS, YEAR } from '@/content/sky';

/** The ring is unrolled into four strips of 90°, stacked in one texture. */
export const STRIPS = 4;
const WIDTH = 4096;
const STRIP = 256;
/** Undoes the difference between pixels per unit along the ring and across it. */
const STRETCH = 1.27;

/** Draws the year: a tick for every day, tens numbered, months in small capitals. */
export async function engraveCalendar(anisotropy: number) {
  await Promise.allSettled([document.fonts.load('96px "Bona Nova SC"'), document.fonts.load('30px "Bona Nova"')]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = STRIP * STRIPS;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';

  const turn = WIDTH * STRIPS;
  /** Runs a drawing at a position along the ring, in every strip it touches. */
  const at = (days: number, reach: number, draw: (x: number) => void) => {
    const x = (days / YEAR) * turn;
    for (let k = 0; k < STRIPS; k++) {
      for (const wrap of [-turn, 0, turn]) {
        const local = x + wrap - k * WIDTH;
        if (local < -reach || local > WIDTH + reach) continue;
        c.save();
        c.beginPath();
        c.rect(0, k * STRIP, WIDTH, STRIP);
        c.clip();
        c.translate(local, k * STRIP);
        c.scale(STRETCH, 1);
        draw(0);
        c.restore();
      }
    }
  };

  let day = 0;
  for (const month of MONTHS) {
    at(day, 20, () => c.fillRect(-2.2, 26, 4.4, 210));
    at(day + month.days / 2, 700, () => {
      c.font = '92px "Bona Nova SC", Georgia, serif';
      c.letterSpacing = '26px';
      c.fillText(month.name, 13, 134);
      c.letterSpacing = '0px';
    });
    for (let d = 0; d < month.days; d++) {
      const ten = d % 10 === 9 && d < 29;
      const five = d % 5 === 4;
      at(day + d + 0.5, 60, () => {
        c.fillRect(ten ? -1.6 : -1, ten ? 192 : five ? 204 : 214, ten ? 3.2 : 2, 236 - (ten ? 192 : five ? 204 : 214));
        if (ten) {
          c.font = '30px "Bona Nova", Georgia, serif';
          c.fillText(String(d + 1), 0, 184);
        }
      });
    }
    day += month.days;
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = anisotropy;
  texture.flipY = false;
  return texture;
}
