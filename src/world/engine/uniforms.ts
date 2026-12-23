import { Matrix4, Vector2, Vector3, Vector4 } from 'three';

/**
 * Uniforms that every material shares by reference: one write per frame
 * reaches the nebula, the stars, the threads, the bezel and the dust.
 */
export const frame = {
  uTime: { value: 0 },
  /** Drawing-buffer size in physical pixels. */
  uRes: { value: new Vector2(1, 1) },
  uDpr: { value: 1 },
  uCamPos: { value: new Vector3() },
  uCamWorld: { value: new Matrix4() },
  uInvProj: { value: new Matrix4() },

  /** The empty centre: where it is, and its mass as a Schwarzschild radius. */
  uVoid: { value: new Vector3() },
  uMass: { value: 0.5 },

  /** Pointer in NDC (xy), its pull (z). */
  uPointer: { value: new Vector3(0, 0, 0) },
  /** The hammer's wave: front radius, strength, charge while held, seconds since the strike. */
  uShock: { value: new Vector4(0, 0, 0, 99) },
  /** Focus distance and aperture, for the threads' and the dust's depth of field. */
  uFocus: { value: new Vector2(14, 5) },

  /** Light coming off the inner disc, and its glow in the disc plane. */
  uFire: { value: 1 },
  uSheet: { value: 0.22 },
  /** Shaft of light in the empty rooms: intensity, radius, floor height. */
  uBeam: { value: new Vector3(0, 1.2, -2.6) },
  /** Nebula: brightness, warmth near the void, extra thickness, position along its slow drift. */
  uNebula: { value: new Vector4(0.62, 0, 0, 0) },
};

export type FrameUniforms = typeof frame;
