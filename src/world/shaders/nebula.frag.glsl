// Ray-marched nebula. Drawn small, jittered every frame and accumulated over
// time, so ~40 steps read as a few hundred. rgb: light gathered, a: how much
// of the sky behind still gets through.
precision highp float;
precision highp sampler3D;

uniform sampler3D tNoise;
uniform sampler2D tHistory;
uniform mat4 uPrevViewProj;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec3 uCamPos;
uniform vec4 uNebula;   // brightness, warmth, thickness, drift
uniform vec4 uShock;
uniform vec3 uBeam;
uniform float uFire;
uniform float uTime;
uniform float uFrame;
uniform float uKeep;    // weight of the history

uniform vec3 cMidnight, cRoyal, cViolet, cUltra, cOrchid, cChampagne;

#include <lens>

in vec2 vUv;
out vec4 fragColor;

const float T_NEAR = 2.5;
const float T_FAR = 74.;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
}

struct Gas { float density; float dust; float hue; float lit; float thread; };

// Cloud shape at p: rolling masses torn by ridged filaments.
float body(vec3 q, float drift, out vec4 a, out vec4 b) {
  a = texture(tNoise, q * vec3(.0150, .0205, .0150) + vec3(0., drift * .25, 0.));
  b = texture(tNoise, q * vec3(.043, .055, .043) + vec3(.41, .13, .67 - drift));
  return (a.r - .5) * 1.35 + (a.g - .42) * .75 + (b.g - .5) * .30 + (b.a - .42) * .42;
}

Gas gas(vec3 p, vec3 toFire, float detail) {
  Gas g = Gas(0., 0., 0., 0., 0.);
  float drift = uTime * .0011 + uNebula.w;
  float r = length(p * vec3(1., 1.25, 1.));
  // A cavity blown clear around the void, walled by cloud, thinning into the dark.
  float envelope = smoothstep(7., 21., r) * (1. - smoothstep(42., 70., r));
  if (envelope < .004) return g;
  // The great wall stands to one side; the other falls away into night.
  vec3 dir = p / max(length(p), 1e-3);
  float wall = dot(dir, normalize(vec3(.35, .10, -1.)));

  vec4 w = texture(tNoise, p * .0088 + vec3(.13, .37 + drift * .3, .71));
  vec3 q = p + (w.rgb - .5) * vec3(38., 22., 38.);
  vec4 a, b;
  float m = body(q, drift, a, b) + (wall - .15) * .34 - .10;
  if (detail > .5) m += (texture(tNoise, q * .147 + vec3(.2, drift * 2., .5)).a - .42) * .17;

  g.density = smoothstep(-.02, .62, m) * envelope;
  g.thread = b.a * b.a;
  g.dust = smoothstep(.56, .74, b.r + (a.b - .5) * .35) * smoothstep(-.10, .25, m) * envelope;
  g.hue = clamp(.42 + (w.a - .45) * .9 + (a.b - .5) * 1.7, 0., 1.);

  // Silver lining: is there less cloud a little way towards the light?
  vec4 a2, b2;
  float towards = body(q + toFire * 1.9, drift, a2, b2) + (wall - .15) * .34 - .10;
  g.lit = clamp((m - towards) * 2.4, 0., 1.);
  return g;
}

void main() {
  vec4 h = uInvProj * vec4(vUv * 2. - 1., 1., 1.);
  vec3 D = normalize(mat3(uCamWorld) * (h.xyz / h.w));
  vec3 C = uCamPos;

  float turn, miss; vec3 D2;
  deflect(C, D, turn, D2, miss);
  bool captured = miss < SHADOW * uMass * .985;
  vec3 pivot = C + D * turn;

  float jitter = fract(ign(gl_FragCoord.xy) + uFrame * .61803398875);
  vec3 light = vec3(0.);
  float through = 1.;
  float span = log(T_FAR / T_NEAR);

  for (int i = 0; i < STEPS; i++) {
    float t = T_NEAR * exp(span * (float(i) + jitter) / float(STEPS));
    float dt = t * span / float(STEPS);
    if (captured && t > turn) { through = 0.; break; }
    vec3 p = t < turn ? C + D * t : pivot + D2 * (t - turn);
    float r = length(p);
    vec3 toFire = -p / max(r, 1e-3);

    // Light of the inner disc, scattered by thin gas everywhere.
    float fire = uFire / (1. + r * r * .055);
    light += through * dt * .0011 * fire * mix(vec3(1., .62, .46), cViolet, smoothstep(2., 11., r));

    // The shaft of light in an empty room.
    if (uBeam.x > .001) {
      float rho = length(p.xz);
      float above = p.y - uBeam.z;
      float width = uBeam.y * (1. - .035 * above);
      float shaft = exp(-rho * rho / (width * width)) * smoothstep(-.12, .12, above) * exp(-above * .085);
      light += through * dt * shaft * uBeam.x * mix(vec3(.98, .44, .30), vec3(1., .80, .56), shaft) * .10;
    }

    Gas g = gas(p, toFire, t < 44. ? 1. : 0.);
    float veil = smoothstep(4., 18., t) * (1. + uNebula.z);
    g.density *= veil;
    g.dust *= veil;
    if (g.density + g.dust > .004) {
      // The hammer's wave lights the gas as it passes.
      float front = r - uShock.x;
      float wave = uShock.y * exp(-front * front * .035);

      float absorb = exp(-(g.density * .085 + g.dust * .42) * dt);
      float near = 1. / (1. + r * r * .0062);
      vec3 deep = mix(cMidnight * 1.6, cRoyal, smoothstep(.15, .6, g.hue));
      deep = mix(deep, cViolet, smoothstep(.55, .95, g.hue));
      // Lit edges run violet, orchid, rose and only at the heart gold: mixing
      // gold straight into violet would turn both to grey.
      vec3 edge = mix(cViolet * 1.3, cUltra, smoothstep(.2, .8, g.hue));
      edge = mix(edge, cOrchid * .9, smoothstep(.14, .42, near) * .8);
      edge = mix(edge, vec3(1., .56, .42), smoothstep(.34, .66, near) * (.6 + uNebula.y * .4));
      edge = mix(edge, cChampagne, smoothstep(.62, .9, near) * .8);
      vec3 source = deep * g.density * (.05 + 1.9 * g.thread * g.thread)
                  + edge * g.lit * (.25 + 2.2 * g.lit) * (.20 + 1.5 * near * uFire)
                  + mix(cOrchid, cChampagne, .4) * wave * (.25 + g.lit * 2.5);
      source *= uNebula.x * (1. - g.dust * .85);
      light += through * (1. - absorb) * source;
      through *= absorb;
      if (through < .02) { through = 0.; break; }
    }
  }

  vec4 now = vec4(light, through);

  // Carry the last frames forward, re-aimed for the new camera.
  vec4 was = uPrevViewProj * vec4(C + D * 30., 1.);
  vec2 uv = was.xy / was.w * .5 + .5;
  float keep = (was.w > 0. && all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) ? uKeep : 0.;
  fragColor = mix(now, texture(tHistory, uv), keep);
}
