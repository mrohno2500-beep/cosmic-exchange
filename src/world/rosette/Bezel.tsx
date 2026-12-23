import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AddEquation, BufferGeometry, CustomBlending, DoubleSide, Float32BufferAttribute, OneFactor, OneMinusSrcAlphaFactor,
  MathUtils, type CanvasTexture, type Mesh, type ShaderMaterial,
} from 'three';
import { colours, glsl } from '../engine/material';
import { frame } from '../engine/uniforms';
import bezelFrag from '../shaders/bezel.frag.glsl?raw';
import bezelVert from '../shaders/bezel.vert.glsl?raw';
import { needleAt } from '../score/needle';
import { bezel } from './bezelUniforms';
import { engraveCalendar } from './engrave';

/** A flat ring with rounded shoulders, turned from a short profile of [radius, height]. */
function ringGeometry() {
  const profile = [[8.16, -0.05], [8.16, 0.035], [8.21, 0.06], [9.37, 0.06], [9.42, 0.035], [9.42, -0.05]];
  const tilt = [[-1, 0], [-0.7, 0.7], [0, 1], [0, 1], [0.7, 0.7], [1, 0]];
  const around = 320;
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= around; i++) {
    const a = (i / around) * Math.PI * 2;
    const x = Math.cos(a);
    const z = Math.sin(a);
    profile.forEach(([r, y], k) => {
      position.push(x * r, y, z * r);
      normal.push(x * tilt[k][0], tilt[k][1], z * tilt[k][0]);
    });
  }
  const n = profile.length;
  for (let i = 0; i < around; i++) {
    for (let k = 0; k < n - 1; k++) {
      const a = i * n + k;
      index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

/** The needle that marks the chosen day: a long faceted lozenge lying at the left of the dial. */
function needleGeometry() {
  // A little wider than it looks: the shader trims and smooths the outline.
  const tip = [-9.44, 0.05, 0];
  const tail = [-11.2, 0.05, 0];
  const ridge = [-9.95, 0.13, 0];
  const left = [-9.95, 0.05, -0.1];
  const right = [-9.95, 0.05, 0.1];
  const faces = [[tip, ridge, left], [tip, right, ridge], [tail, left, ridge], [tail, ridge, right]];
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(faces.flat(2), 3));
  g.computeVertexNormals();
  return g;
}

function bezelMaterial(index: 0 | 1) {
  return glsl({
    vertexShader: bezelVert,
    fragmentShader: bezelFrag,
    uniforms: { ...frame, ...bezel, ...colours, tEngraving: { value: null }, uIndex: { value: index } },
    side: DoubleSide,
    transparent: true,
    depthWrite: index === 0,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
}

/** Months and days in gold on lacquer. Turns with the rosette. */
export function Bezel() {
  const gl = useThree((s) => s.gl);
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(ringGeometry, []);
  const material = useMemo(() => bezelMaterial(0), []);
  const [engraving, setEngraving] = useState<CanvasTexture | null>(null);

  useEffect(() => {
    let gone = false;
    let made: CanvasTexture | null = null;
    void engraveCalendar(Math.min(8, gl.capabilities.getMaxAnisotropy())).then((t) => {
      if (gone) return t.dispose();
      made = t;
      material.uniforms.tEngraving.value = t;
      setEngraving(t);
    });
    return () => {
      gone = true;
      made?.dispose();
    };
  }, [gl, material]);
  useDispose(geometry, material);

  useFrame(() => {
    if (mesh.current) mesh.current.visible = bezel.uShow.value > 0.004 && engraving !== null;
  });
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={2} visible={false} />;
}

/** Stays still while the ring turns beneath it. */
export function Needle() {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(needleGeometry, []);
  const material = useMemo(() => bezelMaterial(1), []);
  useDispose(geometry, material);
  useFrame(({ size }) => {
    if (!mesh.current) return;
    mesh.current.visible = bezel.uShow.value > 0.004;
    mesh.current.rotation.y = Math.PI - MathUtils.degToRad(needleAt(size));
  });
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={2} visible={false} />;
}

function useDispose(geometry: BufferGeometry, material: ShaderMaterial) {
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
}
