import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { Group } from 'three';
import { Bezel } from './Bezel';
import type { Loom } from './Loom';
import { thread, threadGeometry, threadMaterial } from './threads';

/** About two hundred gold threads, and their second image bent under the void. */
export function Rosette({ ref: group, loom, echo }: { ref: RefObject<Group | null>; loom: Loom; echo: boolean }) {
  const wasMoving = useRef(true);
  const geometry = useMemo(() => threadGeometry(loom), [loom]);
  // The second image is a sliver round the shadow: half the points and the two inner bands are plenty.
  const sliver = useMemo(() => threadGeometry(loom, 2, 0.73), [loom]);
  const main = useMemo(() => threadMaterial(loom, 1), [loom]);
  const second = useMemo(() => threadMaterial(loom, -1), [loom]);
  useEffect(
    () => () => {
      geometry.dispose();
      sliver.dispose();
    },
    [geometry, sliver],
  );
  useEffect(
    () => () => {
      main.dispose();
      second.dispose();
    },
    [main, second],
  );

  useFrame(({ camera }) => {
    if (!group.current) return;
    if (!loom.settled || wasMoving.current) geometry.attributes.aMorph.needsUpdate = sliver.attributes.aMorph.needsUpdate = true;
    wasMoving.current = !loom.settled;
    camera.updateMatrixWorld();
    thread.uAxis.value.set(0, 1, 0).transformDirection(group.current.matrixWorld).transformDirection(camera.matrixWorldInverse);
  });

  return (
    <group ref={group}>
      <Bezel />
      {echo && <mesh geometry={sliver} material={second} frustumCulled={false} renderOrder={3} />}
      <mesh geometry={geometry} material={main} frustumCulled={false} renderOrder={5} />
    </group>
  );
}
