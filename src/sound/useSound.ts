import { useEffect } from 'react';
import { rooms } from '@/content/rooms';
import { getStage, live, subscribe } from '@/state/stage';
import { YEAR } from '@/content/sky';
import { HouseSound } from './HouseSound';

/**
 * Lets the house be heard. Off until asked for: the audio graph is only built
 * the first time someone turns the sound on, which is also the click browsers
 * require before they will play anything.
 */
export function useSound() {
  useEffect(() => {
    let ctx: AudioContext | null = null;
    let house: HouseSound | null = null;
    let was = getStage();
    let day = 0;
    let watch = 0;
    let sleep = 0;

    const start = () => {
      ctx ??= new AudioContext();
      house ??= new HouseSound(ctx);
      clearTimeout(sleep);
      void ctx.resume();
      house.volume(0.85);
      day = Math.floor(live.dial * YEAR);
      clearInterval(watch);
      watch = window.setInterval(() => {
        const now = Math.floor(live.dial * YEAR);
        if (now !== day) house?.tick();
        day = now;
      }, 34);
    };
    const stop = () => {
      house?.volume(0, 0.6);
      clearInterval(watch);
      sleep = window.setTimeout(() => void ctx?.suspend(), 800);
    };

    const leave = subscribe(() => {
      const now = getStage();
      if (now.sound !== was.sound) (now.sound ? start : stop)();
      if (now.sound && house) {
        if (now.hammer !== was.hammer) {
          if (now.hammer === 'raised') house.raise();
          else house.release();
          if (now.hammer === 'fallen') house.strike();
        }
        if (now.room !== was.room) house.pluck(rooms.findIndex((r) => r.id === now.room) * 2);
        if (now.name.length > was.name.length) house.pluck(now.name.codePointAt(now.name.length - 1) ?? 0, 0.05);
      }
      was = now;
    });

    const hush = () => {
      if (!ctx || !getStage().sound) return;
      void (document.hidden ? ctx.suspend() : ctx.resume());
    };
    document.addEventListener('visibilitychange', hush);
    return () => {
      leave();
      document.removeEventListener('visibilitychange', hush);
      clearInterval(watch);
      clearTimeout(sleep);
      void ctx?.close();
    };
  }, []);
}
