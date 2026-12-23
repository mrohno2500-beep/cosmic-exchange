precision highp float;
in vec4 vGrain;
out vec4 fragColor;

void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  if (d > 1.) discard;
  // In focus: a soft point. Out of focus: a disc with a faint bright rim, like a lens gives.
  float point = exp(-d * d * 5.5) - .004;
  float disc = smoothstep(1., .86, d) * (.42 + .3 * d * d);
  fragColor = vec4(vGrain.rgb * mix(point, disc, vGrain.w), 0.);
}
