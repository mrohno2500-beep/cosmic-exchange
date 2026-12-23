precision highp float;
precision highp sampler2D;

uniform sampler2D tPos, tVel;
uniform vec3 uCamPos;
uniform vec2 uRes;
uniform vec2 uFocus;
uniform float uDpr;
uniform float uTime;
uniform float uFire;
uniform vec3 uBeam;
uniform vec4 uDust;
uniform vec4 uShock;
uniform vec3 cUltra, cOrchid;

#include <lens>

out vec4 vGrain;   // colour, softness

void main() {
  int side = textureSize(tPos, 0).x;
  ivec2 at = ivec2(gl_VertexID % side, gl_VertexID / side);
  vec4 P = texelFetch(tPos, at, 0), V = texelFetch(tVel, at, 0);
  float gain;
  vec3 seen = bend(P.xyz, uCamPos, 1., gain);
  vec4 view = viewMatrix * vec4(seen, 1.);
  gl_Position = projectionMatrix * view;

  float depth = max(-view.z, .05);
  float px = projectionMatrix[1][1] * uRes.y * .5;
  float size = mix(.0065, .021, pow(V.w, 5.)) * px / depth;
  float blur = uFocus.y * uDpr * 1.5 * abs(depth - uFocus.x) / max(depth, .6);
  float wide = clamp(size + blur, 1.3, 15. * uDpr);
  float light = min(size * size / (wide * wide) * 1.6, 1.);

  float r2 = dot(P.xyz, P.xyz);
  float fire = uFire / (1. + r2 * .035);
  vec3 tint = mix(mix(cUltra, cOrchid, fract(V.w * 7.3)) * .55, vec3(1., .74, .42) * 1.6, clamp(fire * 1.6, 0., 1.));
  float inBeam = uBeam.x * exp(-dot(P.xz, P.xz) / (uBeam.y * uBeam.y)) * smoothstep(-.1, .3, P.y - uBeam.z);
  tint += vec3(1., .78, .52) * inBeam * 2.6;
  tint += vec3(1., .84, .62) * uShock.y * 1.6 * exp(-pow(length(P.xyz) - uShock.x, 2.) * .2);

  // The void stays black: grains crossing in front of it go dark.
  vec3 axis = uVoid - uCamPos;
  float reach = length(axis);
  axis /= reach;
  vec3 v = P.xyz - uCamPos;
  float along = dot(v, axis);
  float miss = length(v - axis * along) * reach / max(along, .1);
  float crossing = step(along, reach) * (1. - smoothstep(.95, 1.2, miss / max(SHADOW * uMass, 1e-3)));

  // Every so often a flake turns and catches the light.
  float flake = fract(V.w * 57.3);
  float glint = pow(.5 + .5 * sin(uTime * (.5 + V.w * 1.6) + V.w * 90.), 14.) * step(.72, flake);
  tint *= .5 + 6. * glint;

  float fade = smoothstep(0., .12, P.w) * smoothstep(1., .9, P.w) * smoothstep(2.5, 8., depth) * (1. - .93 * crossing);
  vGrain = vec4(tint * light * fade * gain * uDust.w * (.35 + .9 * V.w), smoothstep(2., 9., wide / uDpr));
  gl_PointSize = wide * 2.;
}
