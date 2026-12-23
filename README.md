# The Cosmic Exchange

**Live site: https://mrohno2500-beep.github.io/cosmic-exchange/**

An empty flagship for a fictional auction house beyond Earth. There are no lots,
products or listings anywhere in it: only the house, ready for them.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, then a static site in dist/
npm run preview    # serve the build
```

`dist/` uses relative paths, so it runs from any folder of any static host. It
has to be served over http; opening `index.html` as a file will not load it.

Every push to `main` rebuilds the site and publishes it to GitHub Pages
(`.github/workflows/deploy.yml`).

## The idea

Engravers cut looping curves (guilloché) into banknotes because no hand can copy
them. Planets trace the same family of curves across the sky. So the house has
one emblem, a rosette of about 200 gold threads around an empty centre that
bends light, and every section is that same rosette re-woven into something
else. Purple is the atmosphere; gold is only ever thread, rim or inlay.

## Putting a work in a room

Open `src/content/rooms.ts`. Each room has `work: null`. Replace it with a title,
origin, provenance and estimate, and the plate beside the room fills itself in.
Rooms are ways of *showing* something rather than categories, so each future
piece can be staged on its own terms. To add a room:

1. Add its id and copy in `src/content/rooms.ts`.
2. Describe its shape as a curve in `src/world/rosette/forms.ts`.
3. Frame it with a camera shot of the same id in `src/world/score/score.ts`.

The threads work out how to get there from any other form by themselves.

## Where things live

| Folder | What it holds |
| --- | --- |
| `src/content` | Copy, rooms, and the astronomy behind the clock and calendar |
| `src/state` | `stage` (discrete UI state, via React) and `live` (per-frame input, never via React) |
| `src/ui` | Header, dialogs, sections and small parts, each with its own CSS module |
| `src/world` | The 3D scene, as React Three Fiber components |
| `src/world/score` | The camera score: one framed shot per section, blended by scroll |
| `src/world/rosette` | Curve families, the loom that re-weaves them, thread and ring geometry |
| `src/world/engine` | Render pipeline, shared uniforms, quality tiers and the frame governor |
| `src/world/shaders` | All GLSL |
| `src/sound` | The house's sound, synthesised in the browser, off by default |

## How a frame is drawn

1. **Dust.** 50,000 grains are simulated on the GPU, two textures ping-ponged.
2. **Nebula.** Ray-marched through a 3D noise volume at low resolution with
   jittered steps, then accumulated over time with reprojection.
3. **Scene**, in HDR: sky, stars, calendar ring, threads, dust. Everything behind
   the void goes through the same thin-lens equation (`lens.glsl`), the threads
   per vertex and the nebula per ray, so all of it bends together.
4. **Bloom and grade.** A six-level blur, a filmic curve that keeps violet violet,
   and a shade behind whichever side of the frame carries the words.

Each thread is a point list in cylindrical coordinates held in a data texture.
Moving between forms springs every thread from one texture to the other on its
own clock, so the lace loosens and re-knits instead of cross-fading.

## Performance and fallbacks

- `engine/quality.ts` picks a starting tier; `engine/Governor.ts` then watches
  real frame times and trades resolution for smoothness.
- Without WebGL 2, on software rendering, or if the frame rate is hopeless, the
  page shows stills rendered from the same scene (`public/stills`). Re-render
  them with `scripts/stills.py` after changing the look.
- With reduced motion set, the camera cuts between framings instead of
  travelling, and nothing drifts.

## Dependencies

React, React DOM, Three.js and React Three Fiber, plus two typefaces: Bona Nova
and Hanken Grotesk. Scrolling, springs, post-processing, particles and audio are
all written here.
