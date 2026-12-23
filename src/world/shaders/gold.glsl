// The light the gold is seen in: a dark violet room, one tall ivory softbox,
// an ultraviolet kicker and the fire of the inner disc. Directions are in view
// space, so the metal is always lit for the camera.
uniform float uFire;
uniform vec3 cMidnight, cRoyal, cUltra, cOrchid, cGold, cChampagne, cIvory;

vec3 studio(vec3 R, vec3 toVoid, float dist2, float rough) {
  vec3 c = mix(cMidnight * .35, cRoyal * .55, R.y * .5 + .5);
  c += cUltra * .55 * pow(max(dot(R, normalize(vec3(.80, -.30, .35))), 0.), mix(14., 5., rough));
  float key = max(dot(R, normalize(vec3(-.52, .66, .54))), 0.);
  c += cIvory * 8. * pow(key, mix(70., 16., rough)) + cChampagne * .5 * pow(key, 5.);
  float back = max(dot(R, normalize(vec3(.25, .35, -.90))), 0.);
  c += cOrchid * .35 * pow(back, 6.);
  float fire = uFire / (1. + dist2 * .05);
  c += cIvory * 5. * fire * pow(max(dot(R, toVoid), 0.), mix(16., 5., rough));
  return c;
}

// Royal gold to champagne.
vec3 alloy(float tone) {
  return mix(vec3(.86, .47, .115), vec3(1., .79, .47), tone);
}
