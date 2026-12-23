precision highp float;

uniform vec3 uVoid;
uniform float uTime;
uniform float uGlint;
uniform float uLight;
uniform vec3 uAxis;       // the rosette's axis, in view space
uniform float uBeaming;

#include <gold>

in vec3 vView;
in vec3 vAlong;
in vec3 vAcross;
in vec4 vLine;
in vec4 vStyle;
flat in float vPulse;
in float vWave;
out vec4 fragColor;

void main() {
  float x = abs(vLine.x), body = vLine.y, soft = vLine.z;
  float crisp = clamp(body + .5 - x, 0., 1.);
  float edge = x / max(body / max(1. - soft, .02), 1.);
  float cover = mix(crisp, max(exp(-edge * edge * 2.4) - .09, 0.), smoothstep(0., .5, soft));
  float alpha = cover * vLine.w;
  if (alpha < .002) discard;

  // A thread is a polished wire: rebuild its round normal across the ribbon.
  vec3 T = normalize(vAlong), S = normalize(vAcross), V = normalize(-vView);
  vec3 F = normalize(cross(S, T));
  F *= sign(dot(F, V));
  // A hairline is thinner than a pixel, so only wider wires show a rounded side.
  float round_ = smoothstep(.9, 2.4, body) * (1. - soft);
  float n = clamp(vLine.x / max(body + .5, 1.), -1., 1.) * .92 * round_;
  vec3 N = normalize(F * sqrt(1. - n * n) + S * n);

  vec3 toVoid = (viewMatrix * vec4(uVoid, 1.)).xyz - vView;
  float dist2 = dot(toVoid, toVoid);
  toVoid /= sqrt(dist2);
  float rough = mix(.8, .22, round_);
  vec3 R = reflect(-V, N);
  vec3 metal = alloy(vStyle.x);
  vec3 light = studio(R, toVoid, dist2, rough) * metal;

  // Fine threads catch light along their length, the way brushed gold does.
  vec3 H = normalize(V + normalize(vec3(-.52, .66, .54)));
  float brushed = pow(sqrt(max(1. - pow(dot(T, H), 2.), 0.)), 160.);
  light += metal * cIvory * brushed * 1.5;
  light += metal * (.018 + .5 * uFire / (1. + dist2 * dist2 * .02));

  // Orbiting towards us: brighter. Away: a deeper, redder gold.
  if (uBeaming > .001) {
    vec3 course = normalize(cross(uAxis, -toVoid));
    float speed = .46 / sqrt(max(sqrt(dist2) * .42, 1.));
    float beam = pow(1. / (1. - speed * dot(course, V)), 3.);
    light *= mix(1., beam, uBeaming);
  }

  float run = fract(vStyle.z * 2. - uTime * .035 + vStyle.y * 7.);
  light *= uLight;
  light += cIvory * vPulse * uGlint * 3. * exp(-pow((run - .5) * 1400., 2.));

  light += (metal * 1.6 + cIvory * vWave) * vWave * 1.1;   // the hammer's front, burning along the threads

  light *= vStyle.w;
  fragColor = vec4(light * alpha, alpha * .82);
}
