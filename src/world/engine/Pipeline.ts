import {
  AddEquation, CustomBlending, HalfFloatType, LinearFilter, Matrix3, Matrix4, OneFactor, Vector3, Vector4,
  WebGLRenderTarget, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderer,
} from 'three';
import bloomDown from '../shaders/bloomDown.frag.glsl?raw';
import bloomUp from '../shaders/bloomUp.frag.glsl?raw';
import fullscreen from '../shaders/fullscreen.vert.glsl?raw';
import gradeFrag from '../shaders/grade.frag.glsl?raw';
import nebulaFrag from '../shaders/nebula.frag.glsl?raw';
import skyFrag from '../shaders/sky.frag.glsl?raw';
import { Fullscreen } from './Fullscreen';
import { colours, glsl } from './material';
import { createNoiseVolume } from './noiseVolume';
import type { Quality } from './quality';
import { frame } from './uniforms';

const LEVELS = 6;

const target = (depth = false) =>
  new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: depth });

/**
 * Draws one frame:
 *   nebula (small, accumulated) → HDR scene (sky, stars, bezel, threads, dust)
 *   → bloom → grade to screen.
 */
export class Pipeline {
  /** Latest nebula, for layers that sit behind or inside it. */
  readonly nebula: { value: Texture | null } = { value: null };
  readonly look = {
    uBloom: { value: 0.055 },
    uExposure: { value: 1.15 },
    /** Darkens the side that carries the words: direction, amount, softness. */
    uScrim: { value: new Vector4(-1, 0, 0.4, 0.9) },
    uFade: { value: 1 },
    uPlane: { value: new Matrix3() },
  };

  private readonly noise;
  private readonly history = [target(), target()];
  private readonly scene: WebGLRenderTarget;
  private readonly mips = Array.from({ length: LEVELS }, () => target());
  private readonly nebulaMaterial;
  private readonly skyMaterial;
  private readonly downMaterial;
  private readonly upMaterial;
  private readonly gradeMaterial;
  private readonly nebulaPass: Fullscreen;
  private readonly skyPass: Fullscreen;
  private readonly downPass: Fullscreen;
  private readonly upPass: Fullscreen;
  private readonly gradePass: Fullscreen;
  private readonly prevViewProj = new Matrix4();
  private readonly viewProj = new Matrix4();
  private readonly voidScreen = new Vector4();
  private readonly probe = new Vector3();
  private count = 0;
  private fresh = true;
  private width = 1;
  private height = 1;
  private nebulaWidth = 2;
  private nebulaHeight = 2;

  constructor(private readonly gl: WebGLRenderer, quality: Quality) {
    this.noise = createNoiseVolume(gl, quality.volume);
    this.scene = target(true);
    const plain = { depthTest: false, depthWrite: false };

    this.nebulaMaterial = glsl({
      ...plain,
      vertexShader: fullscreen,
      fragmentShader: nebulaFrag,
      defines: { STEPS: quality.steps },
      uniforms: {
        ...frame,
        ...colours,
        tNoise: { value: this.noise.texture },
        tHistory: { value: null },
        uPrevViewProj: { value: this.prevViewProj },
        uFrame: { value: 0 },
        uKeep: { value: 0 },
      },
    });
    this.skyMaterial = glsl({
      ...plain,
      vertexShader: fullscreen,
      fragmentShader: skyFrag,
      uniforms: {
        ...frame,
        ...colours,
        tNoise: { value: this.noise.texture },
        tNebula: this.nebula,
        uPlane: this.look.uPlane,
      },
    });
    this.downMaterial = glsl({
      ...plain,
      vertexShader: fullscreen,
      fragmentShader: bloomDown,
      uniforms: { tMap: { value: null }, uFirst: { value: 0 } },
    });
    this.upMaterial = glsl({
      ...plain,
      vertexShader: fullscreen,
      fragmentShader: bloomUp,
      uniforms: { tMap: { value: null }, uSpread: { value: 1 } },
      transparent: true,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
    });
    this.gradeMaterial = glsl({
      ...plain,
      vertexShader: fullscreen,
      fragmentShader: gradeFrag,
      uniforms: {
        ...frame,
        ...this.look,
        tScene: { value: this.scene.texture },
        tBloom: { value: this.mips[0].texture },
        uVoidScreen: { value: this.voidScreen },
      },
    });
    this.nebulaPass = new Fullscreen(this.nebulaMaterial);
    this.skyPass = new Fullscreen(this.skyMaterial);
    this.downPass = new Fullscreen(this.downMaterial);
    this.upPass = new Fullscreen(this.upMaterial);
    this.gradePass = new Fullscreen(this.gradeMaterial);
  }

  get noiseTexture() {
    return this.noise.texture;
  }

  /** Screen and nebula sizes in physical pixels. */
  setSize(width: number, height: number, nebulaWidth: number, nebulaHeight: number) {
    // The nebula's targets are resized one at a time as they are drawn, so its history survives.
    this.nebulaWidth = Math.max(2, Math.round(nebulaWidth));
    this.nebulaHeight = Math.max(2, Math.round(nebulaHeight));
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    frame.uRes.value.set(width, height);
    this.scene.setSize(width, height);
    let w = width;
    let h = height;
    for (const mip of this.mips) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      mip.setSize(w, h);
    }
  }

  /** Forgets the accumulated nebula, after a jump cut. */
  reset() {
    this.fresh = true;
  }

  render(scene: Scene, camera: PerspectiveCamera) {
    const { gl } = this;
    camera.updateMatrixWorld();
    frame.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
    frame.uCamWorld.value.copy(camera.matrixWorld);
    frame.uInvProj.value.copy(camera.projectionMatrixInverse);
    this.viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.locateVoid(camera);

    const autoClear = gl.autoClear;
    gl.autoClear = false;

    const now = this.history[this.count % 2];
    const before = this.history[(this.count + 1) % 2];
    now.setSize(this.nebulaWidth, this.nebulaHeight);
    const n = this.nebulaMaterial.uniforms;
    n.tHistory.value = before.texture;
    n.uFrame.value = this.count % 1024;
    n.uKeep.value = this.fresh ? 0 : 0.9;
    this.count++;
    this.fresh = false;
    gl.setRenderTarget(now);
    this.nebulaPass.draw(gl);
    this.nebula.value = now.texture;
    this.prevViewProj.copy(this.viewProj);

    gl.setRenderTarget(this.scene);
    gl.clear(true, true, false);
    this.skyPass.draw(gl);
    gl.render(scene, camera);

    this.bloom();

    gl.setRenderTarget(null);
    this.gradePass.draw(gl);
    gl.autoClear = autoClear;
  }

  private bloom() {
    const { gl, mips } = this;
    const down = this.downMaterial.uniforms;
    let source: Texture = this.scene.texture;
    for (let i = 0; i < LEVELS; i++) {
      down.tMap.value = source;
      down.uFirst.value = i === 0 ? 1 : 0;
      gl.setRenderTarget(mips[i]);
      this.downPass.draw(gl);
      source = mips[i].texture;
    }
    const up = this.upMaterial.uniforms;
    for (let i = LEVELS - 1; i > 0; i--) {
      up.tMap.value = mips[i].texture;
      gl.setRenderTarget(mips[i - 1]);
      this.upPass.draw(gl);
    }
  }

  private locateVoid(camera: PerspectiveCamera) {
    const p = this.probe.copy(frame.uVoid.value).applyMatrix4(camera.matrixWorldInverse);
    const depth = -p.z;
    p.applyMatrix4(camera.projectionMatrix);
    const unit = depth > 0 ? (camera.projectionMatrix.elements[5] * 0.5) / depth : 0;
    this.voidScreen.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, unit, depth > 0 ? 1 : 0);
  }

  dispose() {
    this.noise.dispose();
    this.scene.dispose();
    for (const t of [...this.history, ...this.mips]) t.dispose();
    for (const m of [this.nebulaMaterial, this.skyMaterial, this.downMaterial, this.upMaterial, this.gradeMaterial]) m.dispose();
  }
}
