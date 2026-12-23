import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry } from 'three';
import { colours, glsl } from '../engine/material';
import { linear } from '../engine/palette';
import { mulberry } from '../engine/random';
import { frame } from '../engine/uniforms';
import type { Pipeline } from '../engine/Pipeline';
import starFrag from '../shaders/star.frag.glsl?raw';
import starVert from '../shaders/star.vert.glsl?raw';

const DISTANCE = 900;

function starField(count: number) {
  const random = mulberry(4182);
  const position = new Float32Array(count * 3);
  const tint = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const light = new Float32Array(count);
  const seed = new Float32Array(count);
  const tints = [linear('ivory'), linear('silver'), linear('ultraviolet').lerp(linear('ivory'), 0.55), linear('champagne')];
  for (let i = 0; i < count; i++) {
    const y = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    position.set([r * Math.cos(a) * DISTANCE, y * DISTANCE, r * Math.sin(a) * DISTANCE], i * 3);
    // Few bright, many faint: magnitudes follow a steep power law, as real ones do.
    const m = Math.pow(random(), 7);
    size[i] = 1.35 + 2.5 * m;
    light[i] = 0.3 + 0.8 * random() + 13 * m;
    seed[i] = random();
    tints[Math.min(3, Math.floor(random() * 4.4))].toArray(tint, i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('aTint', new BufferAttribute(tint, 3));
  geometry.setAttribute('aSize', new BufferAttribute(size, 1));
  geometry.setAttribute('aLight', new BufferAttribute(light, 1));
  geometry.setAttribute('aSeed', new BufferAttribute(seed, 1));
  return geometry;
}

export function Stars({ pipeline, count }: { pipeline: Pipeline; count: number }) {
  const geometry = useMemo(() => starField(count), [count]);
  const material = useMemo(
    () =>
      glsl({
        vertexShader: starVert,
        fragmentShader: starFrag,
        uniforms: { ...frame, ...colours, tNebula: pipeline.nebula },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: AdditiveBlending,
        premultipliedAlpha: true, // the shader writes light, not coverage
      }),
    [pipeline],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={1} />;
}
