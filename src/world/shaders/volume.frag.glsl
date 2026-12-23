// One slice of a tileable noise volume, baked once on the GPU at start-up.
// r: rolling cloud   g: billows   b: fine turbulence   a: ridged filaments
precision highp float;

uniform float uSlice;
in vec2 vUv;
out vec4 fragColor;

uvec3 pcg3d(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}

vec3 hash(vec3 cell, float period, uint seed) {
  uvec3 c = uvec3(mod(cell, period));
  return vec3(pcg3d(c + uvec3(seed, seed * 7u, seed * 13u))) / 4294967295.;
}

float gradient(vec3 p, float period, uint seed) {
  p *= period;
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float n[8];
  for (int k = 0; k < 8; k++) {
    vec3 o = vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
    n[k] = dot(normalize(hash(i + o, period, seed) * 2. - 1.), f - o);
  }
  return mix(mix(mix(n[0], n[1], u.x), mix(n[2], n[3], u.x), u.y),
             mix(mix(n[4], n[5], u.x), mix(n[6], n[7], u.x), u.y), u.z);
}

float worley(vec3 p, float period, uint seed) {
  p *= period;
  vec3 i = floor(p), f = fract(p);
  float d = 1.;
  for (int x = -1; x <= 1; x++)
  for (int y = -1; y <= 1; y++)
  for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(x, y, z);
    vec3 r = o + hash(i + o, period, seed) - f;
    d = min(d, dot(r, r));
  }
  return 1. - sqrt(d);
}

void main() {
  vec3 p = vec3(vUv, uSlice);
  float cloud = gradient(p, 4., 1u) + .5 * gradient(p, 8., 2u) + .25 * gradient(p, 16., 3u);
  float billow = .6 * worley(p, 4., 4u) + .28 * worley(p, 8., 5u) + .12 * worley(p, 16., 6u);
  float fine = gradient(p, 8., 7u) + .5 * gradient(p, 16., 8u) + .25 * gradient(p, 32., 9u);
  float ridge = 1. - abs(gradient(p, 6., 10u) * 1.8);
  ridge *= .72 + .28 * (1. - abs(gradient(p, 14., 11u) * 1.8));
  fragColor = vec4(cloud * .7 + .5, billow, fine * .7 + .5, ridge * ridge);
}
