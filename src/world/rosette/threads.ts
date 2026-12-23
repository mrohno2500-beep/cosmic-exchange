import {
  AddEquation, BufferAttribute, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry,
  DoubleSide, OneFactor, OneMinusSrcAlphaFactor, Vector3,
} from 'three';
import { colours, glsl } from '../engine/material';
import { frame } from '../engine/uniforms';
import threadFrag from '../shaders/thread.frag.glsl?raw';
import threadVert from '../shaders/thread.vert.glsl?raw';
import { band } from './forms';
import type { Loom } from './Loom';

/** Uniforms the director animates for the rosette as a whole. */
export const thread = {
  uWidth: { value: 1 },
  uGlint: { value: 1 },
  uLight: { value: 0.55 },
  uBeaming: { value: 1 },
  uAxis: { value: new Vector3(0, 1, 0) },
};

/** `stride` skips points along each thread; `share` draws only the inner part of the rosette. */
export function threadGeometry(loom: Loom, stride = 1, share = 1) {
  const geometry = new InstancedBufferGeometry();
  const points = Math.floor((loom.points - 1) / stride) + 1;
  const step = new Float32Array(points * 2);
  const side = new Float32Array(points * 2);
  for (let k = 0; k < points; k++) {
    step[k * 2] = step[k * 2 + 1] = k * stride;
    side[k * 2] = -1;
    side[k * 2 + 1] = 1;
  }
  const index = new Uint16Array((points - 1) * 6);
  for (let k = 0, o = 0; k < points - 1; k++) {
    const a = k * 2;
    index.set([a, a + 1, a + 2, a + 2, a + 1, a + 3], o);
    o += 6;
  }
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.setAttribute('aStep', new BufferAttribute(step, 1));
  geometry.setAttribute('aSide', new BufferAttribute(side, 1));

  // Mostly hairlines, with a heavier wire every so often to give the lace a rhythm.
  const style = new Float32Array(loom.count * 4);
  for (let i = 0; i < loom.count; i++) {
    const { ring, j } = band(i, loom.count);
    const heavy = ring === 1 ? j % 10 === 0 : ring === 2 ? j % 8 === 0 : j % 15 === 0;
    const seed = (i * 0.754877666) % 1;
    const width = heavy ? 0.015 : 0.0042 + 0.002 * seed;
    const tone = ring === 0 ? 0.85 : ring === 1 ? 0.25 + 0.4 * seed : 0.1 + 0.25 * seed;
    style.set([i, width, heavy ? 0.7 : tone, seed], i * 4);
  }
  geometry.setAttribute('aThread', new InstancedBufferAttribute(style, 4));
  const morph = new InstancedBufferAttribute(loom.morph, 1);
  morph.setUsage(DynamicDrawUsage);
  geometry.setAttribute('aMorph', morph);
  geometry.instanceCount = Math.round(loom.count * share);
  return geometry;
}

/** image: 1 draws the threads where gravity shows them, -1 their faint second image under the void. */
export function threadMaterial(loom: Loom, image: 1 | -1) {
  return glsl({
    vertexShader: threadVert,
    fragmentShader: threadFrag,
    uniforms: {
      ...frame,
      ...thread,
      ...colours,
      tFrom: { value: loom.from },
      tTo: { value: loom.to },
      uLast: { value: loom.points - 1 },
      uImage: { value: image },
    },
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
}
