precision highp float;

in float aSize;
in float aLight;
in vec3 aTint;
in float aSeed;

uniform sampler2D tNebula;
uniform vec3 uCamPos;
uniform vec3 uPointer;
uniform float uTime;
uniform float uDpr;

#include <lens>

out vec3 vTint;
out float vSharp;

void main() {
  float gain;
  vec3 P = bend(uCamPos + position, uCamPos, 1., gain);
  vec4 clip = projectionMatrix * viewMatrix * vec4(P, 1.);

  vec2 ndc = clip.xy / clip.w;
  vec2 reach = (ndc - uPointer.xy) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.);
  clip.xy -= reach * uPointer.z * exp(-dot(reach, reach) * 26.) * .5 * clip.w;

  // Two in five stars stand in front of the cloud; the rest shine through it.
  float cloud = clip.w > 0. ? textureLod(tNebula, ndc * .5 + .5, 0.).a : 0.;
  float through = aSeed < .4 ? .6 : cloud;
  float twinkle = .82 + .18 * sin(uTime * (.4 + aSeed * 1.3) + aSeed * 40.);
  vTint = aTint * aLight * twinkle * gain * through;
  float size = aSize * uDpr;
  vSharp = size;
  gl_PointSize = size + 1.;
  gl_Position = clip;
}
