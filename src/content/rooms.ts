/**
 * The house's rooms. Each one is a way of showing a work, not a category, so
 * every future lot can be staged on its own terms.
 */
export type RoomId = 'saleroom' | 'rotunda' | 'nave' | 'cabinet' | 'veil';

/** What a room will hold one day. The house opens with every room empty. */
export interface Work {
  title: string;
  origin: string;
  provenance: string;
  estimate: string;
}

export interface Room {
  id: RoomId;
  name: string;
  /** One line: what this room does for the thing inside it. */
  purpose: string;
  work: Work | null;
}

export const rooms: Room[] = [
  {
    id: 'saleroom',
    name: 'The Saleroom',
    purpose: 'Seventeen tiers around one lit floor, for a work the whole house should watch.',
    work: null,
  },
  {
    id: 'rotunda',
    name: 'The Rotunda',
    purpose: 'A dome with no front and no back, for a work that must be seen from every side.',
    work: null,
  },
  {
    id: 'nave',
    name: 'The Nave',
    purpose: 'A long approach under twenty-two arches, for a work that needs distance first.',
    work: null,
  },
  {
    id: 'cabinet',
    name: 'The Cabinet',
    purpose: 'Four close walls and quiet, for a work that fits in one hand.',
    work: null,
  },
  {
    id: 'veil',
    name: 'The Veil',
    purpose: 'Straight threads that part as you move, for a work shown only by degrees.',
    work: null,
  },
];

/** The lines on an empty room's plate, in the order a catalogue would print them. */
export const plateFields: { key: keyof Work; label: string }[] = [
  { key: 'title', label: 'Work' },
  { key: 'origin', label: 'Origin' },
  { key: 'provenance', label: 'Provenance' },
  { key: 'estimate', label: 'Estimate' },
];
