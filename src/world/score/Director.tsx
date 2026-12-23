import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { MathUtils, Matrix3, Vector3, type Group, type PerspectiveCamera } from 'three';
import { getStage, live, setStage } from '@/state/stage';
import { dust } from '../dust/DustSim';
import type { Pipeline } from '../engine/Pipeline';
import { frame } from '../engine/uniforms';
import { bezel } from '../rosette/bezelUniforms';
import { forms, signature, trace, type FormId } from '../rosette/forms';
import type { Loom } from '../rosette/Loom';
import { thread } from '../rosette/threads';
import { isWide, needleAt } from './needle';
import { blankShot, fitTall, fitWide, locate, measureMarks, mixShots, score, type ShotId } from './score';

const { damp, degToRad, smootherstep, lerp } = MathUtils;
const UP = new Vector3(0, 1, 0);

/** Nearest angle to `from` that points the same way as `to`. */
const nearest = (from: number, to: number) => to + 360 * Math.round((from - to) / 360);

/**
 * Turns input into the world's state once per frame: scroll into camera moves,
 * sections into forms, the pointer into parallax and gravity, a held button
 * into the hammer.
 */
export function Director({ pipeline, loom, group }: { pipeline: Pipeline; loom: Loom; group: RefObject<Group | null> }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const cache = useMemo(() => new Map<string, Float32Array>(), []);
  const shot = useMemo(blankShot, []);
  const look = useMemo(() => new Vector3(), []);
  const plane = useMemo(() => new Matrix3(), []);
  const s = useRef({
    y: 0,
    clock: 0,
    intro: 0,
    turn: 20,
    form: '',
    wanted: '',
    waited: 0,
    px: 0,
    py: 0,
    pull: 0,
    charge: 0,
    lift: 0,
    strike: 99,
    power: 0,
    near: 'arrival' as ShotId,
    fade: 1,
  }).current;

  const woven = (key: string) => {
    let form = cache.get(key);
    if (!form) {
      const curve = key.startsWith('signature:') ? signature(key.slice(10)) : forms[key as FormId];
      form = trace(curve, loom.count, loom.points);
      if (cache.size > 40) cache.delete([...cache.keys()].find((k) => k.startsWith('signature:')) ?? '');
      cache.set(key, form);
    }
    return form;
  };

  useEffect(() => {
    measureMarks();
    document.fonts.ready.then(measureMarks); // lines may wrap differently in the real typeface
    const observer = new ResizeObserver(() => measureMarks());
    observer.observe(document.body);
    addEventListener('resize', measureMarks);
    s.y = scrollY;
    // Weave the forms ahead of time, one per idle moment.
    const queue = Object.keys(forms);
    let id = 0;
    const idle = () => {
      const next = queue.shift();
      if (!next) return;
      woven(next);
      id = window.setTimeout(idle, 160);
    };
    id = window.setTimeout(idle, 5200); // after the entrance
    return () => {
      observer.disconnect();
      removeEventListener('resize', measureMarks);
      clearTimeout(id);
    };
  }, []);

  // The still-frame build jumps straight to a finished framing.
  useEffect(() => {
    if (import.meta.env.VITE_STILL !== '1') return;
    Object.assign(window, {
      __live: live,
      __snap: (over: Partial<typeof s> = {}) => {
        measureMarks();
        Object.assign(s, { y: scrollY, intro: 1, form: '', waited: 9, near: locate(scrollY).from }, over);
        const { from, to, t } = locate(scrollY);
        const shown = t < 0.5 ? from : to;
        const { heading, bezel: ring } = score[shown];
        bezel.uShow.value = ring;
        if (heading !== null) s.turn = heading;
        if (shown === 'calendar') s.turn = (live.dial % 1) * 360 - needleAt({ width: innerWidth, height: innerHeight });
        pipeline.reset();
      },
    });
  }, [pipeline]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const calm = live.reducedMotion;
    s.clock += dt;
    if (getStage().open) s.intro = calm ? 1 : Math.min(1, s.intro + dt / 4.6);
    frame.uTime.value = calm ? 40 : s.clock + 40;

    /* Where are we on the page? */
    s.y = calm ? scrollY : damp(s.y, scrollY, 5.2, dt);
    const { from, to, t } = locate(s.y);
    const near = t < 0.5 ? from : to;
    if (calm) {
      // No camera travel: dim, cut to the next framing, brighten.
      if (near !== s.near) {
        s.fade = Math.max(0, s.fade - dt * 5);
        if (s.fade === 0) {
          s.near = near;
          pipeline.reset();
        }
      } else s.fade = Math.min(1, s.fade + dt * 2.5);
    } else s.near = near;
    const a = calm ? s.near : from;
    const b = calm ? s.near : to;
    const k = calm ? 0 : t;
    mixShots(shot, score[a], score[b], k);
    live.shot = s.near;

    /* Which form should the threads take? Wait a moment, so a fast scroll does not flicker. */
    const target = score[s.near];
    const key = target.form === 'signature' ? `signature:${getStage().name}` : target.form;
    if (key !== s.wanted) {
      s.wanted = key;
      s.waited = 0;
    }
    s.waited += dt;
    if (s.form !== s.wanted && (s.waited > 0.11 || s.form === '')) {
      if (s.form === '' || calm) loom.set(woven(s.wanted));
      else loom.weave(woven(s.wanted));
      s.form = s.wanted;
    }

    /* The hammer. */
    if (live.holding) s.charge = Math.min(1, s.charge + dt / 1.5);
    else {
      if (s.charge > 0.16) {
        s.strike = 0;
        s.power = 0.45 + 0.55 * s.charge;
        setStage({ hammer: 'fallen' });
      }
      s.charge = 0;
    }
    s.lift = live.holding ? damp(s.lift, smootherstep(s.charge, 0, 1), 7, dt) : damp(s.lift, 0, 15, dt);
    s.strike += dt;
    const struck = s.strike < 6 ? s.power * Math.exp(-s.strike * 0.85) * smootherstep(s.strike, 0.02, 0.16) : 0;
    const flash = s.strike < 6 ? s.power * Math.exp(-s.strike * 3.4) : 0;
    frame.uShock.value.set(1.2 + 11.5 * Math.pow(s.strike, 0.82), struck * (calm ? 0.35 : 1), s.lift * (calm ? 0.3 : 1), s.strike);

    /* Pointer: parallax for the camera, gravity for the threads and the dust. */
    const p = live.pointer;
    s.px = damp(s.px, calm ? 0 : p.x, 2.6, dt);
    s.py = damp(s.py, calm ? 0 : p.y, 2.6, dt);
    s.pull = damp(s.pull, p.active && !calm ? 1 : 0, 3, dt);
    const g = frame.uPointer.value;
    g.set(damp(g.x, p.x, 9, dt), damp(g.y, p.y, 9, dt), s.pull * 0.58);

    /* Entrance: a line of gold, then gravity switches on and lifts it over the void. */
    const rise = smootherstep(s.intro, 0.12, 0.86);
    const heavy = smootherstep(s.intro, 0.16, 0.72);
    const dawn = smootherstep(s.intro, 0.28, 1);

    /* Camera. */
    const aspect = size.width / size.height;
    const scrim = pipeline.look.uScrim.value;
    let shiftX: number;
    let shiftY: number;
    let back: number;
    if (isWide(size)) {
      // Words beside the shape: step back in squarish windows, and sink a little in short ones.
      const one = fitWide(a, size.height);
      const two = fitWide(b, size.height);
      shiftX = shot.shift[0];
      shiftY = lerp(one.y, two.y, k) - shot.sink * smootherstep(760 - size.height, 0, 170);
      back = lerp(one.back, two.back, k) * (1 + Math.max(0, 16 / 9 / aspect - 1) * shot.hold);
      scrim.set(...shot.scrim);
    } else {
      // Words under it, or over it: take the room they leave.
      const one = fitTall(a, size.height);
      const two = fitTall(b, size.height);
      shiftX = shot.tall[0];
      shiftY = lerp(one.y, two.y, k);
      back = lerp(one.back, two.back, k);
      scrim.set(0, 1 - 2 * lerp(one.below, two.below, k), 0.42, 0.9);
    }
    const drift = calm ? 0 : 1;
    const az = degToRad(shot.azimuth - s.px * 3.4 + Math.sin(s.clock * 0.071) * 1.3 * drift + (1 - rise) * -16);
    const el = degToRad(shot.elevation * rise + s.py * 1.9 * rise + Math.sin(s.clock * 0.093) * 0.35 * drift * rise);
    const distance = shot.distance * back * lerp(1.22, 1, rise) * (1 - s.lift * 0.05);
    camera.fov = shot.fov;
    camera.position.set(Math.sin(az) * Math.cos(el) * distance, Math.sin(el) * distance + shot.target, Math.cos(az) * Math.cos(el) * distance);
    camera.up.copy(UP);
    camera.lookAt(look.set(0, shot.target, 0));
    if (flash > 0.01 && !calm) camera.rotateZ(Math.sin(s.strike * 42) * flash * 0.004);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // Slide the frame, not the camera, so the perspective stays true.
    camera.projectionMatrix.elements[8] = -shiftX;
    camera.projectionMatrix.elements[9] = -shiftY;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    live.centre.x = (shiftX * 0.5 + 0.5) * size.width;
    live.centre.y = (0.5 - shiftY * 0.5) * size.height;

    /* Rosette: free to turn, held at a heading, or turned by hand as the calendar's dial. */
    if (group.current) {
      if (s.near === 'calendar') {
        // Bring the chosen day under the needle.
        s.turn = damp(s.turn, nearest(s.turn, (live.dial % 1) * 360 - needleAt(size)), 9, dt);
      } else if (target.heading !== null) s.turn = damp(s.turn, nearest(s.turn, target.heading), 2.4, dt);
      else if (!calm) s.turn += shot.spin * dt;
      group.current.rotation.set(degToRad(shot.tilt), degToRad(s.turn), 0);
      group.current.updateWorldMatrix(true, false);
      pipeline.look.uPlane.value.copy(plane.setFromMatrix4(group.current.matrixWorld).transpose());
    }

    /* Everything the shaders need to know. */
    frame.uMass.value = shot.mass * heavy * (1 + s.lift * 0.22) + 1e-4;
    frame.uFire.value = shot.fire * (0.35 + 0.65 * dawn) * (1 + s.lift * 0.7) + flash * 2.4;
    frame.uSheet.value = shot.sheet * dawn * (1 + s.lift);
    frame.uBeam.value.set(shot.beam, 1.05, shot.floor);
    frame.uNebula.value.set(shot.nebula * dawn * (1 - s.lift * 0.55), 0, 0, shot.drift);
    frame.uFocus.value.set(camera.position.length(), shot.aperture);
    dust.uDust.value.set(shot.dust[0], shot.dust[1], shot.dust[2], shot.dust[3] * dawn);
    dust.uHurry.value = damp(dust.uHurry.value, loom.settled ? 1 : 9, 5, dt);
    dust.uAim.value.set(g.x, g.y, 0.5).unproject(camera).sub(camera.position).normalize();
    thread.uWidth.value = shot.weight;
    thread.uLight.value = shot.light * lerp(1.7, 1, rise);
    thread.uBeaming.value = shot.beaming;
    bezel.uShow.value = damp(bezel.uShow.value, target.bezel, 2.6, dt);
    pipeline.look.uExposure.value = shot.exposure * (1 + flash * 0.35);
    pipeline.look.uBloom.value = 0.055 + flash * 0.07;
    pipeline.look.uFade.value = s.fade;
  }, -1);

  return null;
}
