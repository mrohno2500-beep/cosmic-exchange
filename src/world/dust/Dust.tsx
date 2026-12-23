import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BufferGeometry } from 'three';
import { live } from '@/state/stage';
import { colours, glsl } from '../engine/material';
import type { Pipeline } from '../engine/Pipeline';
import { frame } from '../engine/uniforms';
import dustFrag from '../shaders/dust.frag.glsl?raw';
import dustVert from '../shaders/dust.vert.glsl?raw';
import { DustSim, dust } from './DustSim';

/** Tens of thousands of grains in orbit. They feel the pointer, the light and the hammer. */
export function Dust({ pipeline, side }: { pipeline: Pipeline; side: number }) {
  const gl = useThree((s) => s.gl);
  const sim = useMemo(() => new DustSim(side, pipeline.noiseTexture, gl.extensions.has('EXT_color_buffer_float')), [side, pipeline, gl]);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setDrawRange(0, side * side); // positions live in a texture; the shader reads them by vertex index
    return g;
  }, [side]);
  const material = useMemo(
    () =>
      glsl({
        vertexShader: dustVert,
        fragmentShader: dustFrag,
        uniforms: { ...frame, ...dust, ...colours, tPos: sim.pos, tVel: sim.vel },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        premultipliedAlpha: true, // the shader writes light, not coverage
      }),
    [sim, pipeline],
  );
  useEffect(() => () => sim.dispose(), [sim]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  // With reduced motion the dust hangs still, and is placed afresh at each cut.
  const room = useRef('');
  useFrame((_, dt) => {
    if (live.reducedMotion && room.current !== live.shot) sim.scatter();
    room.current = live.shot;
    sim.step(gl, live.reducedMotion ? 0 : Math.min(dt, 1 / 30));
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={6} />;
}
