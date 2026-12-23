precision highp float;
in vec3 vTint;
in float vSharp;
out vec4 fragColor;

void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float f = exp(-d * d * 5.) - .0067;
  if (f <= 0.) discard;
  fragColor = vec4(vTint * f, 0.);
}
