// One gold thread as a camera-facing ribbon. Its shape comes from two data
// textures (the form it is leaving, the form it is becoming) that hold
// cylindrical coordinates, so threads slide along their orbits as they re-weave.
precision highp float;
precision highp sampler2D;

in float aStep;
in float aSide;
in vec4 aThread;   // row, half-width, tone, seed
in float aMorph;

uniform sampler2D tFrom, tTo;
uniform float uLast;
uniform float uImage;
uniform float uTime;
uniform float uDpr;
uniform vec2 uRes;
uniform vec2 uFocus;
uniform vec3 uPointer;
uniform vec3 uCamPos;
uniform vec4 uShock;
uniform float uWidth;

#include <lens>

out vec3 vView;
out vec3 vAlong;
out vec3 vAcross;
out vec4 vLine;     // offset px, half-width px, blur share, opacity
out vec4 vStyle;    // tone, seed, position along the thread, light
flat out float vPulse;
out float vWave;

float wave = 0.;   // the hammer's front, where it crosses this point

vec3 shape(float k, out float gain) {
  ivec2 at = ivec2(int(clamp(k, 0., uLast)), int(aThread.x));
  vec4 c = mix(texelFetch(tFrom, at, 0), texelFetch(tTo, at, 0), aMorph);
  float mid = max(aMorph * (1. - aMorph) * 4., 0.);
  c.z += mid * sin(c.y * 2. + aThread.w * 6.2832) * .55;

  // The hammer: space is lifted while held, then falls outwards as a ring.
  c.z += uShock.z * 4.6 * exp(-c.x * c.x * .055) * (.82 + .18 * sin(aThread.w * 40.));
  float front = c.x - uShock.x;
  wave = uShock.y * exp(-front * front * .8);
  c.z += wave * 1.9 - uShock.y * .7 * exp(-pow(front + 1.9, 2.) * .8);
  c.x += wave * .3;

  c.z += sin(c.y * 3. + uTime * .35 + aThread.w * 6.2832) * .018 * c.x * .3;
  gain = c.w;
  return vec3(c.x * cos(c.y), c.z, c.x * sin(c.y));
}

vec3 seen(float k, out float gain, out float bright) {
  vec3 P = (modelMatrix * vec4(shape(k, gain), 1.)).xyz;
  return (viewMatrix * vec4(bend(P, uCamPos, uImage, bright), 1.)).xyz;
}

void main() {
  float gain, bright, g0, b0;
  vec3 p = seen(aStep, gain, bright);
  float lit = wave;
  vec3 a = seen(aStep - 1., g0, b0), b = seen(aStep + 1., g0, b0);
  vec3 along = normalize(b - a + 1e-6);

  float px = projectionMatrix[1][1] * uRes.y * .5;   // pixels per unit at depth 1
  float depth = max(-p.z, .05);

  // The pointer has a little gravity of its own.
  vec2 aim = (uPointer.xy + projectionMatrix[2].xy) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  vec2 reach = p.xy / depth - aim;
  float pull = uPointer.z * exp(-dot(reach, reach) * 90.);
  p.xy -= reach * pull * .55 * depth;

  float half_ = aThread.y * uWidth * clamp(gain, .75, 2.6) * px / depth;
  float blur = uFocus.y * uDpr * abs(depth - uFocus.x) / max(depth, .6);
  blur = max(blur - .6 * uDpr, 0.) * min(1., 9. / uFocus.x + .3);
  float body = max(half_, .5);
  float wide = body + blur + 1.;

  vec3 across = normalize(cross(along, p));
  vec3 q = p + across * aSide * wide * depth / px;

  vView = p;
  vAlong = along;
  vAcross = across;
  vLine = vec4(aSide * wide, body, blur / (body + blur), min(half_ / body, 1.) * body / (body + blur * .9));
  vLine.w *= smoothstep(.35, 1.8, depth) * (uImage > 0. ? 1. : bright);
  vStyle = vec4(aThread.z, aThread.w, aStep / uLast, gain * bright * (uImage > 0. ? 1. : .75));
  vWave = lit;
  vPulse = fract(aThread.w * 91.7) < .12 ? 1. : 0.;
  gl_Position = projectionMatrix * vec4(q, 1.);
}
