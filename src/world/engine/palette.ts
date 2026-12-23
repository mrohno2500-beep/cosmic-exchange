import { Color } from 'three';

/** The whole identity in ten colours. CSS mirrors these in styles/tokens.css. */
export const hex = {
  void: '#05030c',
  midnight: '#0a1034',
  royal: '#36177a',
  violet: '#6a35d6',
  ultraviolet: '#8f6cff',
  orchid: '#c07be6',
  gold: '#c9a24b',
  champagne: '#ecd9a8',
  ivory: '#f4eddc',
  silver: '#b9bccb',
} as const;

/** Linear-light colour for shader use. */
export const linear = (name: keyof typeof hex) => new Color(hex[name]);
