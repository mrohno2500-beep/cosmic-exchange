precision highp float;
uniform sampler2D tMap;
uniform float uFirst;
in vec2 vUv;
out vec4 fragColor;

vec3 tap(vec2 o) { return min(texture(tMap, vUv + o / vec2(textureSize(tMap, 0))).rgb, vec3(60.)); }
float weight(vec3 c) { return 1. / (1. + max(c.r, max(c.g, c.b)) * uFirst); }

void main() {
  vec3 a = tap(vec2(-2, 2)), b = tap(vec2(0, 2)), c = tap(vec2(2, 2));
  vec3 d = tap(vec2(-2, 0)), e = tap(vec2(0, 0)), f = tap(vec2(2, 0));
  vec3 g = tap(vec2(-2, -2)), h = tap(vec2(0, -2)), i = tap(vec2(2, -2));
  vec3 j = tap(vec2(-1, 1)), k = tap(vec2(1, 1)), l = tap(vec2(-1, -1)), m = tap(vec2(1, -1));
  vec3 s0 = (j + k + l + m) * .25, s1 = (a + b + d + e) * .25, s2 = (b + c + e + f) * .25;
  vec3 s3 = (d + e + g + h) * .25, s4 = (e + f + h + i) * .25;
  float w0 = .5 * weight(s0), w1 = .125 * weight(s1), w2 = .125 * weight(s2), w3 = .125 * weight(s3), w4 = .125 * weight(s4);
  fragColor = vec4((s0 * w0 + s1 * w1 + s2 * w2 + s3 * w3 + s4 * w4) / (w0 + w1 + w2 + w3 + w4), 1.);
}
