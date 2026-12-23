import { useSyncExternalStore } from 'react';
import type { RoomId } from '@/content/rooms';
import { dateToTurns } from '@/content/sky';

export type Panel = 'signin' | 'menu' | null;

/** What the interface shows. Changes re-render React; keep it for discrete states only. */
export interface Stage {
  /** pending until WebGL answers, then live or still (the fallback image). */
  world: 'pending' | 'live' | 'still';
  /** The entrance has begun: the first frame is on screen. */
  open: boolean;
  room: RoomId;
  panel: Panel;
  sound: boolean;
  /** Name typed in the paddle section; the rosette is woven from it. */
  name: string;
  /** Hammer: at rest, rising while held, or just fallen. */
  hammer: 'rest' | 'raised' | 'fallen';
}

let stage: Stage = {
  world: 'pending',
  open: false,
  room: 'saleroom',
  panel: null,
  sound: false,
  name: '',
  hammer: 'rest',
};

const listeners = new Set<() => void>();

export const getStage = () => stage;

export function setStage(change: Partial<Stage>) {
  const next = { ...stage, ...change };
  if ((Object.keys(change) as (keyof Stage)[]).every((key) => stage[key] === next[key])) return;
  stage = next;
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Reads one slice of the stage; the component re-renders only when that slice changes. */
export function useStage<T>(select: (stage: Stage) => T): T {
  return useSyncExternalStore(subscribe, () => select(stage));
}

/**
 * Continuous input, written by event handlers and read once per frame by the
 * director. Never goes through React.
 */
export const live = {
  /** Pointer in NDC, and whether a fine pointer is over the page. */
  pointer: { x: 0, y: 0, active: false },
  /** Where the calendar is turned to, in turns of the ring (see content/sky). */
  dial: dateToTurns(new Date()),
  /** Screen position of the void in CSS pixels, written by the director for the dial's drag maths. */
  centre: { x: 0, y: 0 },
  /** The shot the world is showing, written by the director. */
  shot: 'arrival',
  /** The hammer is being held. */
  holding: false,
  reducedMotion: false,
};
