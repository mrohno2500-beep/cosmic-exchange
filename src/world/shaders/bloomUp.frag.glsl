precision highp float;
uniform sampler2D tMap;
uniform float uSpread;
in vec2 vUv;
out vec4 fragColor;

void main() {
  vec2 px = uSpread / vec2(textureSize(tMap, 0));
  vec3 s = texture(tMap, vUv).rgb * 4.;
  s += (texture(tMap, vUv + vec2(px.x, 0.)).rgb + texture(tMap, vUv - vec2(px.x, 0.)).rgb
      + texture(tMap, vUv + vec2(0., px.y)).rgb + texture(tMap, vUv - vec2(0., px.y)).rgb) * 2.;
  s += texture(tMap, vUv + px).rgb + texture(tMap, vUv - px).rgb
     + texture(tMap, vUv + vec2(px.x, -px.y)).rgb + texture(tMap, vUv + vec2(-px.x, px.y)).rgb;
  fragColor = vec4(s / 16., 1.);
}
