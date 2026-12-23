import {
  GLSL3, HalfFloatType, LinearFilter, RepeatWrapping, RGBAFormat, ShaderMaterial, WebGL3DRenderTarget,
  type WebGLRenderer,
} from 'three';
import fullscreenVert from '../shaders/fullscreen.vert.glsl?raw';
import volumeFrag from '../shaders/volume.frag.glsl?raw';
import { Fullscreen } from './Fullscreen';

/** Bakes a tileable 3D noise texture on the GPU, one draw per slice. */
export function createNoiseVolume(gl: WebGLRenderer, size = 64) {
  const target = new WebGL3DRenderTarget(size, size, size, {
    format: RGBAFormat,
    type: HalfFloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  target.texture.wrapS = target.texture.wrapT = target.texture.wrapR = RepeatWrapping;

  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: fullscreenVert,
    fragmentShader: volumeFrag,
    uniforms: { uSlice: { value: 0 } },
    depthTest: false,
    depthWrite: false,
  });
  const pass = new Fullscreen(material);
  for (let z = 0; z < size; z++) {
    material.uniforms.uSlice.value = (z + 0.5) / size;
    gl.setRenderTarget(target, z);
    pass.draw(gl);
  }
  gl.setRenderTarget(null);
  material.dispose();
  return target;
}
