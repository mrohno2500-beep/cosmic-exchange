// Gravity, shared by every layer. The void bends light by 2·rs/b, so a point
// behind it is seen where the thin-lens equation puts it, not where it is.
uniform vec3 uVoid;
uniform float uMass;

const float SHADOW = 2.598; // apparent radius of the shadow, in Schwarzschild radii

// Where P appears from C. image: 1 = the main image, -1 = the faint second one.
vec3 bend(vec3 P, vec3 C, float image, out float gain) {
  gain = 1.;
  vec3 axis = uVoid - C;
  float dl = length(axis);
  axis /= dl;
  vec3 v = P - C;
  float ds = dot(v, axis), dls = ds - dl;
  if (dls <= 0. || uMass < 1e-3) {
    gain = image > 0. ? 1. : 0.;
    return P;
  }
  vec3 w = v - axis * ds;
  float lw = max(length(w), 1e-5);
  float eta = lw * dl / ds;                    // offset in the lens plane, unlensed
  float onset = dls * dls / (dls + .9);         // eased in, so no thread kinks as it passes the void
  float ring2 = 2. * uMass * onset * dl / ds;  // Einstein radius squared
  float q = sqrt(eta * eta + 4. * ring2);
  float xi;
  if (image > 0.) {
    // Nothing behind the void can be seen inside its shadow; paths bunch up at the rim.
    xi = max(.5 * (eta + q), SHADOW * uMass * 1.035 * smoothstep(0., .8, dls));
    gain = clamp(xi / max(q, 1e-4), .35, 1.);
  } else {
    float x = .5 * (q - eta);
    float edge = SHADOW * uMass;
    xi = -(edge * 1.03 + x * .16);             // the second image hugs the shadow
    gain = clamp(x / max(q, 1e-4), 0., 1.) * smoothstep(0., .6, dls);
  }
  return C + axis * ds + (w / lw) * (xi * ds / dl);
}

// Direction of a ray after it passes the void, and where it turns.
void deflect(vec3 C, vec3 D, out float turn, out vec3 D2, out float miss) {
  vec3 axis = uVoid - C;
  turn = dot(axis, D);
  vec3 near = C + D * turn - uVoid;
  miss = length(near);
  D2 = D;
  if (turn <= 0. || uMass < 1e-3) { turn = 1e6; miss = 1e6; return; }
  float a = min(2. * uMass / max(miss, 1e-3), 1.6);
  vec3 inward = -near / max(miss, 1e-4);
  D2 = normalize(D * cos(a) + inward * sin(a));
}
