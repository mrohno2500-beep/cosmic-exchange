// One step of the dust, for every grain at once. Two targets: where each
// grain is (and how much life it has left), and how it is moving.
precision highp float;
precision highp sampler2D;
precision highp sampler3D;

uniform sampler2D tPos, tVel;
uniform sampler3D tNoise;
uniform float uTime;
uniform float uStep;
uniform float uBorn;       // 1 on the first step: place every grain
uniform float uHurry;
uniform vec4 uDust;        // orbit, spread, flatness, amount
uniform vec3 uCamPos;
uniform vec3 uAim;         // direction of the pointer's ray
uniform vec3 uPointer;
uniform vec4 uShock;
uniform vec3 uBeam;
uniform vec3 uVoid;
uniform float uMass;

in vec2 vUv;
layout(location = 0) out vec4 outPos;
layout(location = 1) out vec4 outVel;

vec3 hash3(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

vec3 orbit(vec3 p) {
  float r = max(length(p.xz), .6);
  return vec3(-p.z, 0., p.x) / r * (1.15 / sqrt(r)) * uDust.x;
}

void main() {
  vec4 P = texture(tPos, vUv), V = texture(tVel, vUv);
  vec3 h = hash3(vec3(vUv * 917., fract(uTime * .37) * 311.));
  float seed = hash3(vec3(vUv * 523., 7.)).x;

  if (uBorn > .5 || P.w <= 0. || length(P.xyz) > 46.) {
    vec3 k = hash3(vec3(vUv.yx * 1291., fract(uTime * .61) * 173.));
    float r = mix(1.8, uDust.y, pow(h.x, .62));
    if (seed < .16) r = mix(uDust.y, uDust.y * 2.2, h.x);     // a few strays, far out
    float a = h.y * 6.28318;
    float y = (k.x + k.y + k.z - 1.5) * mix(uDust.y * .9, .35 + r * .06, 1. - uDust.z);
    if (uBeam.x > .05 && seed > .62) {                         // and some in the light
      r = uBeam.y * 1.5 * sqrt(h.x);
      y = uBeam.z + k.x * 9.;
    }
    vec3 p = vec3(cos(a) * r, y, sin(a) * r);
    outPos = vec4(p, uBorn > .5 ? .1 + h.z * 1. : 1.);
    outVel = vec4(orbit(p), seed);
    return;
  }

  vec3 p = P.xyz, v = V.xyz;
  // Slow currents, read from the same noise the nebula is made of.
  vec3 q = p * .055 + vec3(0., uTime * .006, seed * .05);
  vec3 n1 = texture(tNoise, q).rgb - .5;
  vec3 n2 = texture(tNoise, q.zxy * 2.3 + .37).brg - .5;
  vec3 current = (cross(n1, vec3(.4, 1., .2)) * 2.2 + n2 * .7) * .55;
  float fallSpeed = uBeam.x * .16 * exp(-dot(p.xz, p.xz) / (uBeam.y * uBeam.y * 2.));
  vec3 want = orbit(p) + current * mix(1., .55, uDust.x) - vec3(0., fallSpeed, 0.);

  // Raising the hammer draws everything in.
  float r = max(length(p), .4);
  want -= p / r * uShock.z * (2.4 + 5. / r);
  want += vec3(-p.z, 0., p.x) / r * uShock.z * 3.2;
  v += (want - v) * (1. - exp(-uStep * 1.7));

  // The pointer pulls grains towards its ray and sets them turning about it.
  vec3 rel = p - uCamPos;
  float along = dot(rel, uAim);
  vec3 away = rel - uAim * along;
  float d2 = dot(away, away) / max(along * along * .012, .05);
  float pull = uPointer.z * exp(-d2 * .8);
  v += (-away * 5. + cross(uAim, away) * 7.) * pull * uStep;

  // Its fall throws them out again.
  float front = length(p) - uShock.x;
  v += p / r * uShock.y * exp(-front * front * .35) * uStep * 46.;

  p += v * uStep;
  float swallowed = step(length(p - uVoid), 2.6 * uMass);
  outPos = vec4(p, swallowed > .5 ? 0. : P.w - uStep * uHurry * (.035 + .05 * seed));
  outVel = vec4(v, V.w);
}
