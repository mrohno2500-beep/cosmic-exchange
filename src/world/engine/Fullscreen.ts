import { BufferGeometry, Camera, Float32BufferAttribute, Mesh, Scene, type Material, type WebGLRenderer } from 'three';

const triangle = new BufferGeometry();
triangle.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));

const camera = new Camera();

/** Draws one material over the whole of the current render target. */
export class Fullscreen {
  private readonly scene = new Scene();
  private readonly mesh: Mesh;

  constructor(material: Material) {
    this.mesh = new Mesh(triangle, material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    this.scene.matrixAutoUpdate = false;
  }

  draw(gl: WebGLRenderer) {
    gl.render(this.scene, camera);
  }
}
