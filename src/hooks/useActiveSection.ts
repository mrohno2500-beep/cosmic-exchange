import { useEffect, useState } from 'react';

/** The id of the section under the middle of the screen, or null between named sections. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join();
  useEffect(() => {
    let queued = false;
    const read = () => {
      queued = false;
      const middle = innerHeight / 2;
      const found = key.split(',').find((id) => {
        const box = document.getElementById(id)?.getBoundingClientRect();
        return box && box.top <= middle && box.bottom > middle;
      });
      setActive(found ?? null);
    };
    const ask = () => {
      if (!queued) requestAnimationFrame(read);
      queued = true;
    };
    read();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, [key]);
  return active;
}
