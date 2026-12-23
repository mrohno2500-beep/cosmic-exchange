/**
 * Can this browser draw the world live? It needs WebGL 2 on real graphics
 * hardware, and floating-point render targets for the light and the dust.
 */
export function canDrawLive() {
  if (import.meta.env.VITE_STILL === '1') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    const hdr = gl?.getExtension('EXT_color_buffer_float') ?? gl?.getExtension('EXT_color_buffer_half_float');
    const able = Boolean(gl && hdr && gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) >= 4);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return able;
  } catch {
    return false;
  }
}
