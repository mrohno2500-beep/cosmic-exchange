precision highp float;

uniform vec3 uCamPos;
uniform float uShow;

#include <lens>

out vec3 vLocal;
out vec3 vNormalV;
out vec3 vTurnV;
out vec3 vViewP;

void main() {
  float gain;
  vec3 local = position;
  local.xz *= mix(1.06, 1., uShow);
  vLocal = position;
  vec3 P = bend((modelMatrix * vec4(local, 1.)).xyz, uCamPos, 1., gain);
  vec4 view = viewMatrix * vec4(P, 1.);
  vViewP = view.xyz;
  vNormalV = normalMatrix * normal;
  vTurnV = normalMatrix * normalize(vec3(-position.z, 0., position.x));
  gl_Position = projectionMatrix * view;
}
