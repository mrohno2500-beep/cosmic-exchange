import { useEffect } from 'react';
import { useStage } from '@/state/stage';

/**
 * Lifts the loading screen that index.html draws before any script runs. Its
 * gold line lies exactly where the rosette is first seen edge-on, so the page
 * hands over from one to the other without a cut.
 */
export function Threshold() {
  const ready = useStage((s) => s.open || s.world === 'still');
  useEffect(() => {
    const el = document.getElementById('threshold');
    if (!ready || !el) return;
    el.classList.add('lifted');
    const id = setTimeout(() => el.remove(), 2600);
    return () => clearTimeout(id);
  }, [ready]);
  return null;
}
