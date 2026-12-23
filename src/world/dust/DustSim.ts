import { FloatType, HalfFloatType, NearestFilter, RGBAFormat, Vector3, Vector4, WebGLRenderTarget, type Data3DTexture, type Texture, type WebGLRenderer } from 'three';
import { Fullscreen } from '../engine/Fullscreen';
import { glsl } from '../engine/material';
import { frame } from '../engine/uniforms';
import dustSim from '../shaders/dustSim.frag.glsl?raw';
import fullscreen from '../shaders/fullscreen.vert.glsl?raw';

/** Set by the director. */
export const dust = {
  uDust: { value: new Vector4(1, 10, 0.25, 1) },
  uAim: { value: new Vector3(0, 0, -1) },
  /** How fast grains age. Raised while the threads re-weave, so the dust regroups with them. */
  uHurry: { value: 1 },
};

/** Grains simulated on the GPU: two textures of positions and velocities, swapped every step. */
export class DustSim {
  readonly pos: { value: Texture | null } = { value: null };
  readonly vel: { value: Texture | null } = { value: null };
  private readonly targets: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly material;
  private readonly pass: Fullscreen;
  private turn = 0;
  private born = false;

  /** `precise`: the device can draw to 32-bit float textures; some phones stop at 16. */
  constructor(readonly side: number, noise: Data3DTexture, precise: boolean) {
    const make = () =>
      new WebGLRenderTarget(side, side, {
        count: 2,
        type: precise ? FloatType : HalfFloatType,
        format: RGBAFormat,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        depthBuffer: false,
      });
    this.targets = [make(), make()];
    this.material = glsl({
      vertexShader: fullscreen,
      fragmentShader: dustSim,
      uniforms: {
        ...frame,
        ...dust,
        tPos: { value: null },
        tVel: { value: null },
        tNoise: { value: noise },
        uStep: { value: 0 },
        uBorn: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.pass = new Fullscreen(this.material);
  }

  /** Places every grain afresh on the next step. */
  scatter() {
    this.born = false;
  }

  step(gl: WebGLRenderer, dt: number) {
    const from = this.targets[this.turn];
    const to = this.targets[1 - this.turn];
    const u = this.material.uniforms;
    u.tPos.value = from.textures[0];
    u.tVel.value = from.textures[1];
    u.uStep.value = dt;
    u.uBorn.value = this.born ? 0 : 1;
    this.born = true;
    const before = gl.getRenderTarget();
    gl.setRenderTarget(to);
    this.pass.draw(gl);
    gl.setRenderTarget(before);
    this.turn = 1 - this.turn;
    this.pos.value = to.textures[0];
    this.vel.value = to.textures[1];
  }

  dispose() {
    this.targets.forEach((t) => t.dispose());
    this.material.dispose();
  }
}
