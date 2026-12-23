// Full-resolution backdrop: the nebula scaled up, the glow in the plane of
// the rosette, the shadow of the void and the thin ring of light around it.
precision highp float;
precision highp sampler3D;

uniform sampler2D tNebula;
uniform sampler3D tNoise;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform mat3 uPlane;       // world to rosette space
uniform vec3 uCamPos;
uniform float uTime;
uniform float uSheet;
uniform float uFire;
uniform vec3 cMidnight, cViolet, cGold, cChampagne, cIvory, cOrchid;

#include <lens>

in vec2 vUv;
out vec4 fragColor;

// B-spline through four bilinear taps: hides the low resolution completely.
vec4 smoothTap(sampler2D tex, vec2 uv) {
  vec2 size = vec2(textureSize(tex, 0));
  vec2 p = uv * size - .5, i = floor(p), f = p - i;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6.;
  vec2 w1 = (4. - 6. * f * f + 3. * f * f * f) / 6.;
  vec2 w3 = f * f * f / 6.;
  vec2 w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (i - .5 + w1 / g0) / size, h1 = (i + 1.5 + w3 / g1) / size;
  return (texture(tex, h0) * g0.x + texture(tex, vec2(h1.x, h0.y)) * g1.x) * g0.y
       + (texture(tex, vec2(h0.x, h1.y)) * g0.x + texture(tex, h1) * g1.x) * g1.y;
}

// Fine dust orbiting in the plane of the rosette.
vec3 sheet(vec3 origin, vec3 dir, float limit, float sharp) {
  vec3 o = uPlane * (origin - uVoid), d = uPlane * dir;
  if (abs(d.y) < 1e-4) return vec3(0.);
  float t = -o.y / d.y;
  if (t < 0. || t > limit) return vec3(0.);
  vec3 p = o + d * t;
  float r = length(p.xz);
  float body = smoothstep(1.75, 2.5, r) * exp(-(r - 2.2) * .46);
  if (body < .002) return vec3(0.);
  float a = atan(p.z, p.x);
  float swirl = a + 2.6 * log(r) - uTime * .05 / sqrt(r);
  float n = texture(tNoise, vec3(r * .23, cos(swirl) * .11, sin(swirl) * .11)).r;
  float grain = texture(tNoise, vec3(r * 1.7, cos(swirl) * .06, sin(swirl) * .06)).b;
  body *= (.35 + 1.3 * n) * (.55 + .9 * grain);
  // Matter coming towards us is brighter than matter leaving.
  vec3 along = normalize(vec3(-p.z, 0., p.x));
  float beam = pow(1. / (1. - .42 * dot(along, -d) / sqrt(max(r * .5, 1.))), 3.);
  float graze = min(1. / max(abs(d.y), .12), 5.);
  vec3 tint = mix(cIvory, mix(cChampagne, cGold, smoothstep(3., 6., r)), smoothstep(2., 3.4, r));
  tint = mix(tint, cOrchid * .5, smoothstep(5., 9., r) * .6);
  return tint * body * beam * graze * sharp;
}

void main() {
  vec4 h = uInvProj * vec4(vUv * 2. - 1., 1., 1.);
  vec3 D = normalize(mat3(uCamWorld) * (h.xyz / h.w));
  vec3 C = uCamPos;
  float turn, miss; vec3 D2;
  deflect(C, D, turn, D2, miss);

  vec4 neb = smoothTap(tNebula, vUv);
  vec3 far = mix(cMidnight * .030, cViolet * .010, D2.y * .5 + .5);
  vec3 col = neb.rgb + far * neb.a;

  float edge = SHADOW * uMass;
  float aa = max(fwidth(miss), 1e-4);
  bool lensed = turn < 1e5;
  float shadow = lensed ? 1. - smoothstep(edge - aa, edge + aa, miss) : 0.;

  vec3 front = vec3(0.), back = vec3(0.);
  if (uSheet > .001) {
    front = sheet(C, D, lensed ? turn : 1e6, 1.);
    if (lensed) back = sheet(C + D * turn, D2, 1e6, 1.);
  }
  col += back * uSheet * .11;
  col *= 1. - shadow;
  col += front * uSheet * .11;

  if (lensed) {
    // Photon ring, brighter on the side where the disc turns towards us.
    vec3 rel = (C + D * turn - uVoid) / max(miss, 1e-4);
    vec3 axis = transpose(uPlane) * vec3(0., 1., 0.);
    float side = dot(cross(axis, rel), -D);
    float x = (miss - edge * 1.015) / (edge * .011 + aa * .8);
    float halo = (miss - edge) / (edge * .22);
    float ring = exp(-x * x) * 2.6 + step(0., halo) * exp(-halo * 2.2) * .10;
    col += vec3(1., .84, .62) * ring * uFire * max(.8 + .8 * side, .1);
  }
  fragColor = vec4(max(col, 0.), 1.);
}
