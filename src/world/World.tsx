import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { NoToneMapping, WebGLRenderer, type Group, type PerspectiveCamera } from 'three';
import { setStage } from '@/state/stage';
import { Dust } from './dust/Dust';
import { Governor } from './engine/Governor';
import { Pipeline } from './engine/Pipeline';
import { pickTier, tiers, type Quality } from './engine/quality';
import { frame } from './engine/uniforms';
import { Needle } from './rosette/Bezel';
import { Loom } from './rosette/Loom';
import { Rosette } from './rosette/Rosette';
import { Director } from './score/Director';
import { Stars } from './sky/Stars';

/** The still-frame test build draws on demand instead of looping. */
const STILL = import.meta.env.VITE_STILL === '1';

function Scene() {
  const gl = useThree((s) => s.gl);
  const quality = useMemo<Quality>(() => tiers[STILL ? 'high' : pickTier(gl.getContext())], [gl]);
  const group = useRef<Group>(null);
  const pipeline = useMemo(() => new Pipeline(gl, quality), [gl, quality]);
  const loom = useMemo(() => new Loom(quality.threads, quality.points), [quality]);
  const governor = useMemo(() => new Governor(quality), [quality]);
  const frames = useRef(0);

  useEffect(() => () => pipeline.dispose(), [pipeline]);
  useEffect(() => () => loom.dispose(), [loom]);

  // Priority 1 hands rendering over to the pipeline; everything else runs before it.
  useFrame(({ scene, camera, size }, dt) => {
    if (!STILL) governor.sample(dt);
    if (governor.beaten) setStage({ world: 'still' });
    const dpr = governor.dpr(size.width, size.height);
    const width = Math.floor(size.width * dpr);
    const height = Math.floor(size.height * dpr);
    if (gl.domElement.width !== width || gl.domElement.height !== height) gl.setDrawingBufferSize(size.width, size.height, dpr);
    frame.uDpr.value = dpr;
    pipeline.setSize(width, height, size.width * governor.nebula, size.height * governor.nebula);
    loom.update(Math.min(dt, 0.05));
    pipeline.render(scene, camera as PerspectiveCamera);
    // Two frames in, every shader has compiled and the picture is real.
    if (++frames.current === 2) setStage({ world: 'live', open: true });
  }, 1);

  useEffect(() => {
    if (STILL) Object.assign(window, { __w: { gl, pipeline, loom, frame } });
  }, [gl, pipeline, loom]);

  return (
    <>
      <Director pipeline={pipeline} loom={loom} group={group} />
      <Stars pipeline={pipeline} count={quality.stars} />
      <Rosette ref={group} loom={loom} echo={quality.echo} />
      <Needle />
      <Dust pipeline={pipeline} side={quality.dust} />
    </>
  );
}

export function World() {
  return (
    <Canvas
      className="world"
      frameloop={STILL ? 'never' : 'always'}
      dpr={1}
      resize={{ scroll: false }}
      camera={{ fov: 38, near: 0.1, far: 2000, position: [0, 0, 16] }}
      gl={(props) => {
        const renderer = new WebGLRenderer({
          canvas: props.canvas as HTMLCanvasElement,
          antialias: false,
          alpha: false,
          depth: false,
          stencil: false,
          powerPreference: 'high-performance',
        });
        renderer.toneMapping = NoToneMapping;
        return renderer;
      }}
      onCreated={({ gl, advance, scene }) => {
        gl.domElement.addEventListener('webglcontextlost', () => setStage({ world: 'still' }));
        if (STILL) Object.assign(window, { __advance: advance, __scene: scene });
      }}
    >
      <Scene />
    </Canvas>
  );
}
