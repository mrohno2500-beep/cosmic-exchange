import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { setStage, useStage } from '@/state/stage';
import { canDrawLive } from '@/world/support';
import { Stills } from './Stills';

const World = lazy(() => import('@/world/World').then((m) => ({ default: m.World })));

/** If the scene throws, the page carries on with stills. */
class Safety extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('The live scene stopped, showing stills instead.', error);
    setStage({ world: 'still' });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Backdrop() {
  const world = useStage((s) => s.world);
  useEffect(() => {
    if (!canDrawLive()) setStage({ world: 'still' });
  }, []);
  if (world === 'still') return <Stills />;
  return (
    <Safety>
      <Suspense fallback={null}>
        <World />
      </Suspense>
    </Safety>
  );
}
