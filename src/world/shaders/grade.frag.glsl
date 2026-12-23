// Last pass: the hammer's ripple, bloom, exposure, filmic curve, grain.
precision highp float;

uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform vec2 uRes;
uniform vec4 uShock;
uniform vec4 uVoidScreen;  // xy in uv, z apparent size, w visibility
uniform float uBloom;
uniform float uExposure;
uniform float uTime;
uniform vec4 uScrim;       // direction xy, amount, softness
uniform float uFade;

in vec2 vUv;
out vec4 fragColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Filmic curve on the brightest channel, with highlights easing towards ivory:
// violets keep their hue and gold rolls off instead of turning yellow.
vec3 film(vec3 x) {
  float peak = max(x.r, max(x.g, x.b));
  float y = peak * (peak * 2.51 + .03) / (peak * (peak * 2.43 + .59) + .14);
  vec3 c = x * (y / max(peak, 1e-5));
  float bleach = smoothstep(.9, 7., peak);
  return mix(c, vec3(y) * vec3(1., .965, .89), bleach * .78);
}

void main() {
  vec2 uv = vUv;
  vec2 aspect = vec2(uRes.x / uRes.y, 1.);

  if (uShock.y > .001 && uVoidScreen.w > 0.) {
    vec2 d = (uv - uVoidScreen.xy) * aspect;
    float r = length(d);
    float x = (r - uShock.x * uVoidScreen.z) / .07;
    uv -= d / max(r, 1e-4) / aspect * x * exp(-x * x) * .05 * uShock.y;
  }

  vec2 off = (uv - .5) * dot(uv - .5, uv - .5) * .003;
  vec3 col = vec3(texture(tScene, uv + off).r, texture(tScene, uv).g, texture(tScene, uv - off).b);
  col = mix(col, texture(tBloom, uv).rgb, uBloom);

  // Quiet the side of the frame that carries the words.
  float words = smoothstep(-uScrim.w, uScrim.w, dot(vUv * 2. - 1., uScrim.xy));
  col *= 1. - uScrim.z * words;
  vec2 v = (vUv - .5) * vec2(1.05, 1.2);
  col *= 1. - smoothstep(.12, .95, dot(v, v) * 1.5) * .75;

  col = film(col * uExposure);
  float grey = dot(col, vec3(.2126, .7152, .0722));
  col = max(mix(vec3(grey), col, 1.14), 0.);
  col = pow(max(col, 0.), vec3(1. / 2.2));
  // Deepest shadows lean midnight rather than black.
  col += vec3(.010, .006, .022) * (1. - smoothstep(0., .25, max(col.r, max(col.g, col.b))));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .016;
  fragColor = vec4(col * uFade, 1.);
}
