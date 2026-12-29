"use strict";
// CSS Color 4 chromaticities and OKLab coefficients:
// https://www.w3.org/TR/css-color-4/#predefined
// https://www.w3.org/TR/css-color-4/#color-conversion-code
// Each color space has one link to its parent. Conversions stop at their
// first shared space to avoid unnecessary round trips (especially at gray).
const spaces = new Map(),
  names = new Map();
function add(id, channels, parent, up, down, css = id) {
  const space = { id, channels, css, parent: spaces.get(parent), up, down };
  spaces.set(id, space);
  names.set(css, id);
}
const rgb = ["red", "green", "blue"],
  xyz = ["x", "y", "z"];
const polar = ["lightness", "chroma", "hue"],
  cartesian = ["lightness", "a", "b"];
const hue = (h) => (h < 0 || h >= 360 ? ((h % 360) + 360) % 360 : h);
const rad = Math.PI / 180;
function rectangular([l, c, h]) {
  return [l, c * Math.cos(h * rad), c * Math.sin(h * rad)];
}
function cylindrical([l, a, b], tiny) {
  const c = Math.hypot(a, b);
  return c < tiny ? [l, 0, null] : [l, c, hue(Math.atan2(b, a) / rad)];
}
function multiply(m, [x, y, z]) {
  return [
    m[0] * x + m[1] * y + m[2] * z,
    m[3] * x + m[4] * y + m[5] * z,
    m[6] * x + m[7] * y + m[8] * z,
  ];
}
function inverse([a, b, c, d, e, f, g, h, i]) {
  const adj = [
    e * i - f * h,
    c * h - b * i,
    b * f - c * e,
    f * g - d * i,
    a * i - c * g,
    c * d - a * f,
    d * h - e * g,
    b * g - a * h,
    a * e - b * d,
  ];
  const det = a * adj[0] + b * adj[3] + c * adj[6];
  return adj.map((x) => x / det);
}
const white = (x, y) => [x / y, 1, (1 - x - y) / y];
const d65 = white(0.3127, 0.329),
  d50 = white(0.3457, 0.3585);
add("xyz-d65", xyz);
names.set("xyz", "xyz-d65");
// Bradford-adapted CSS white points.
const adapt = [
  1.047929792544997, 0.02294687060161, -0.050192266289205, 0.029627808770056,
  0.99043442675388, -0.017073799063419, -0.009243040646205, 0.015055191490298,
  0.751874281428137,
];
const restore = inverse(adapt);
add(
  "xyz-d50",
  xyz,
  "xyz-d65",
  (v) => multiply(restore, v),
  (v) => multiply(adapt, v),
);

function rgbSpace(name, primaries, parent = "xyz-d65") {
  // Solve for the three primary intensities whose sum equals the white point.
  const [r, g, b] = primaries.map(([x, y]) => white(x, y));
  const axes = [...r.keys()].flatMap((i) => [r[i], g[i], b[i]]);
  const intensity = multiply(inverse(axes), parent === "xyz-d65" ? d65 : d50);
  const forward = axes.map((a, i) => a * intensity[i % 3]);
  const reverse = inverse(forward);
  add(
    name,
    rgb,
    parent,
    (v) => multiply(forward, v),
    (v) => multiply(reverse, v),
    name === "p3-linear" ? "display-p3-linear" : name,
  );
}
const odd = (fn) => (n) => Math.sign(n) * fn(Math.abs(n));
function encode(name, css, decode, encode) {
  const linear = odd(decode),
    nonlinear = odd(encode);
  add(
    name,
    rgb,
    name + "-linear",
    (v) => v.map(linear),
    (v) => v.map(nonlinear),
    css,
  );
}
rgbSpace("srgb-linear", [
  [0.64, 0.33],
  [0.3, 0.6],
  [0.15, 0.06],
]);
rgbSpace("p3-linear", [
  [0.68, 0.32],
  [0.265, 0.69],
  [0.15, 0.06],
]);
for (const id of ["srgb", "p3"])
  encode(
    id,
    id === "srgb" ? id : "display-p3",
    (t) => (t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4),
    (t) => (t <= 0.0031308 ? t * 12.92 : 1.055 * t ** (1 / 2.4) - 0.055),
  );
rgbSpace("a98rgb-linear", [
  [0.64, 0.33],
  [0.21, 0.71],
  [0.15, 0.06],
]);
encode(
  "a98rgb",
  "a98-rgb",
  (t) => t ** (563 / 256),
  (t) => t ** (256 / 563),
);
rgbSpace(
  "prophoto-linear",
  [
    [0.734699, 0.265301],
    [0.159597, 0.840403],
    [0.036598, 0.000105],
  ],
  "xyz-d50",
);
encode(
  "prophoto",
  "prophoto-rgb",
  (t) => (t < 1 / 32 ? t / 16 : t ** 1.8),
  (t) => (t < 1 / 512 ? t * 16 : t ** (1 / 1.8)),
);
rgbSpace("rec2020-linear", [
  [0.708, 0.292],
  [0.17, 0.797],
  [0.131, 0.046],
]);
encode(
  "rec2020",
  "rec2020",
  (t) => t ** 2.4,
  (t) => t ** (1 / 2.4),
);

function wheel(h) {
  const sector = hue(h) / 60,
    x = 1 - Math.abs((sector % 2) - 1);
  switch (Math.floor(sector)) {
    case 0:
      return [1, x, 0];
    case 1:
      return [x, 1, 0];
    case 2:
      return [0, 1, x];
    case 3:
      return [0, x, 1];
    case 4:
      return [x, 0, 1];
    default:
      return [1, 0, x];
  }
}
function angle([r, g, b], max, span) {
  if (span < 1e-14) return null;
  const n =
    r === max
      ? (g - b) / span
      : g === max
        ? 2 + (b - r) / span
        : 4 + (r - g) / span;
  return hue(60 * n);
}
add(
  "hsl",
  ["hue", "saturation", "lightness"],
  "srgb",
  ([h, s, l]) => {
    const radius = (s * Math.min(l, 100 - l)) / 10000;
    return wheel(h).map((t) => l / 100 + radius * (2 * t - 1));
  },
  (v) => {
    const max = Math.max(...v),
      min = Math.min(...v),
      d = max - min,
      l = (max + min) / 2;
    let h = angle(v, max, d);
    const cap = 1 - Math.abs(2 * l - 1);
    const s = h === null || !cap ? 0 : d / cap;
    if (s < 0) h = hue(h + 180);
    return [h, 100 * Math.abs(s), l * 100];
  },
);
add(
  "hwb",
  ["hue", "whiteness", "blackness"],
  "srgb",
  ([h, w, b]) =>
    w + b >= 100
      ? Array(3).fill(w / (w + b))
      : wheel(h).map((t) => (w + t * (100 - w - b)) / 100),
  (v) => {
    const max = Math.max(...v),
      min = Math.min(...v);
    return [angle(v, max, max - min), 100 * min, 100 * (1 - max)];
  },
);

const delta = 6 / 29;
const labCurve = (t) =>
  t > delta ** 3 ? Math.cbrt(t) : t / (3 * delta * delta) + 4 / 29;
const undoLab = (t) => (t > delta ? t ** 3 : 3 * delta * delta * (t - 4 / 29));
add(
  "lab",
  cartesian,
  "xyz-d50",
  ([l, a, b]) => {
    const f = (l + 16) / 116;
    return [f + a / 500, f, f - b / 200].map((t, i) => d50[i] * undoLab(t));
  },
  (v) => {
    const [x, y, z] = v.map((t, i) => labCurve(t / d50[i]));
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  },
);
const cones = [
  0.819022437996703, 0.3619062600528904, -0.1288737815209879,
  0.0329836539323885, 0.9292868615863434, 0.0361446663506424,
  0.0481771893596242, 0.2642395317527308, 0.6335478284694309,
];
const opponent = [
  0.210454268309314, 0.7936177747023054, -0.0040720430116193,
  1.9779985324311684, -2.42859224204858, 0.450593709617411, 0.0259040424655478,
  0.7827717124575296, -0.8086757549230774,
];
const toXYZ = inverse(cones),
  toLMS = inverse(opponent);
add(
  "oklab",
  cartesian,
  "xyz-d65",
  (v) =>
    multiply(
      toXYZ,
      multiply(toLMS, v).map((t) => t * t * t),
    ),
  (v) => multiply(opponent, multiply(cones, v).map(Math.cbrt)),
);
add("oklch", polar, "oklab", rectangular, (v) => cylindrical(v, 4e-6));
add("lch", polar, "lab", rectangular, (v) => cylindrical(v, 0.000025));

function space(name) {
  const def = spaces.get(name) ?? spaces.get(names.get(name));
  if (!def)
    throw new RangeError("Unsupported Sass color space " + String(name));
  return def;
}
const routes = new Map();
function route(a, b) {
  const key = a.id + ":" + b.id;
  if (routes.has(key)) return routes.get(key);
  const ancestors = new Map();
  let steps = [];
  for (let c = a; c; c = c.parent) {
    ancestors.set(c, steps);
    steps = steps.concat(c.up);
  }
  let dest = b,
    down = [];
  while (!ancestors.has(dest)) {
    down.unshift(dest.down);
    dest = dest.parent;
  }
  const path = ancestors.get(dest).concat(down);
  routes.set(key, path);
  return path;
}
function convert(v, a, b) {
  if (a === b) return v.slice();
  let out = v.includes(null) ? v.map((x) => x ?? 0) : v;
  for (const fn of route(a, b)) out = fn(out);
  return out;
}
function limit(def) {
  if (def.channels === rgb) return def;
  if (def.id === "hsl" || def.id === "hwb") return space("srgb");
}
module.exports = { space, convert, limit, hue };
