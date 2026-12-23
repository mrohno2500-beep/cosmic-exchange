// The calendar's ring: violet-black lacquer, polished rims, gold inlay.
precision highp float;

uniform sampler2D tEngraving;
uniform vec3 uVoid;
uniform float uShow;
uniform float uIndex;     // 1 for the fixed needle, which is solid gold

#include <gold>

in vec3 vLocal;
in vec3 vNormalV;
in vec3 vTurnV;
in vec3 vViewP;
out vec4 fragColor;

const float INNER = 8.24, OUTER = 9.34;

void main() {
  float r = length(vLocal.xz);
  float a = atan(vLocal.z, vLocal.x) / 6.28318530718 + 1.;
  if (uIndex < .5 && fract(a + .5) > uShow * 1.04) discard;   // drawn in from the needle, round the year

  vec3 N = normalize(vNormalV), V = normalize(-vViewP), T = normalize(vTurnV);
  float inlay = 1., grain = 0., cover;
  if (uIndex < .5) {
    float across = (OUTER - r) / (OUTER - INNER);
    float along = fract(a) * 4.;
    vec2 uv = vec2(fract(along), (floor(along) + clamp(across, .004, .996)) / 4.);
    // Derivatives of the unbroken coordinates, so strip joins leave no seam.
    float px = fwidth(r) + 1e-5;
    vec2 gx = vec2(dot(dFdx(vLocal.xz), vec2(-vLocal.z, vLocal.x)) / (r * r) * .63662, dFdx(across) / 4.);
    vec2 gy = vec2(dot(dFdy(vLocal.xz), vec2(-vLocal.z, vLocal.x)) / (r * r) * .63662, dFdy(across) / 4.);
    float ink = textureGrad(tEngraving, uv, gx, gy).r;
    float rim = max(1. - smoothstep(INNER - .02 - px, INNER - .02 + px, r), smoothstep(OUTER + .02 - px, OUTER + .02 + px, r));
    inlay = max(ink, rim);
    grain = sin(r * 420.) * .5 + sin(r * 977. + 1.7) * .5;
    // Edges are antialiased here rather than by multisampling the whole frame.
    cover = clamp((r - 8.16) / px, 0., 1.) * clamp((9.42 - r) / px, 0., 1.);
  } else {
    float s = r;   // the needle lies along a radius: widest near its tip
    float half_ = .08 * min((11.1 - s) / 1.15, (s - 9.5) / .45);
    float off = abs(dot(vLocal.xz, vec2(0., 1.)));
    cover = clamp((half_ - off) / (fwidth(off) + 1e-5) + .5, 0., 1.);
  }

  vec3 toVoid = (viewMatrix * vec4(uVoid, 1.)).xyz - vViewP;
  float dist2 = dot(toVoid, toVoid);
  toVoid /= sqrt(dist2);

  // Lacquer: nearly black, with a soft reflection that grows towards the edge.
  vec3 R = reflect(-V, N);
  float fresnel = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.);
  vec3 lacquer = vec3(.0065, .0035, .017) + studio(R, toVoid, dist2, .15) * fresnel * .8;

  // Inlay: brushed round the ring, so its highlight is a pair of bright fans.
  vec3 H = normalize(V + normalize(vec3(-.52, .66, .54)));
  float th = dot(T, H);
  float fan = pow(sqrt(max(1. - th * th, 0.)), 60.) * (.75 + .25 * grain);
  vec3 metal = alloy(.45);
  vec3 gold = metal * (studio(R, toVoid, dist2, .7) * .55 + cIvory * fan * .8 + .16);

  vec3 col = mix(lacquer, gold, inlay);
  float edge = smoothstep(0., .02, uShow);
  float alpha = mix(.90, 1., inlay) * edge * cover;
  fragColor = vec4(col * alpha, alpha);
}
