"use strict";
// CSS Color 4. Coordinates are XYZ with Y=1 at the reference white.
// Build transforms once from the defining chromaticities rather than
// keeping separately rounded forward and reverse RGB tables.
const keywords = require("vcss-color-keywords");
const namedColors = Object.fromEntries(
  Object.entries(keywords).map(([key, hex]) => {
    const rgb = parseInt(hex.slice(1), 16);
    return [key, [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255]];
  }),
);
function transform(m) {
  const [a, b, c, d, e, f, g, h, i] = m;
  return (v) => [
    a * v[0] + b * v[1] + c * v[2],
    d * v[0] + e * v[1] + f * v[2],
    g * v[0] + h * v[1] + i * v[2],
  ];
}
function inverse([a, b, c, d, e, f, g, h, i]) {
  const cofactors = [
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
  const det = a * cofactors[0] + b * cofactors[3] + c * cofactors[6];
  return cofactors.map((x) => x / det);
}
function compose(left, right) {
  const apply = transform(left);
  const columns = [0, 1, 2].map((i) =>
    apply([right[i], right[i + 3], right[i + 6]]),
  );
  return left.map((_, i) => columns[i % 3][Math.floor(i / 3)]);
}
const scaleColumns = (matrix, amount) =>
  matrix.map((n, i) => n * amount[i % 3]);
const white = (x, y) => [x / y, 1, (1 - x - y) / y];
const D50 = white(0.3457, 0.3585),
  D65 = white(0.3127, 0.329);
const cones = [
  0.8951, 0.2664, -0.1614, -0.7502, 1.7135, 0.0367, 0.0389, -0.0685, 1.0296,
];
const bradford = transform(cones);
const warm = bradford(D50),
  cool = bradford(D65);
const adaptation = compose(
  scaleColumns(
    inverse(cones),
    warm.map((v, i) => v / cool[i]),
  ),
  cones,
);
const to50 = transform(adaptation),
  to65 = transform(inverse(adaptation));
function primaries(reference, r, g, b) {
  const [rx, ry] = r,
    [gx, gy] = g,
    [bx, by] = b;
  const axes = [rx, gx, bx, ry, gy, by, 1 - rx - ry, 1 - gx - gy, 1 - bx - by];
  return scaleColumns(axes, transform(inverse(axes))(reference));
}
function channels(fn) {
  return (v) => [fn(v[0]), fn(v[1]), fn(v[2])];
}
const power = (exponent) => (x) => Math.sign(x) * Math.abs(x) ** exponent;
const linearize = (x) =>
  Math.abs(x) <= 0.04045
    ? x / 12.92
    : Math.sign(x) * ((Math.abs(x) + 0.055) / 1.055) ** 2.4;
const encode = (x) =>
  Math.abs(x) <= 0.0031308
    ? 12.92 * x
    : Math.sign(x) * (1.055 * Math.abs(x) ** (1 / 2.4) - 0.055);
const lin_sRGB = channels(linearize),
  gam_sRGB = channels(encode);
const proLinear = (x) =>
  Math.abs(x) <= 1 / 32 ? x / 16 : Math.sign(x) * Math.abs(x) ** 1.8;
const proEncoded = (x) =>
  Math.abs(x) <= 1 / 512 ? x * 16 : Math.sign(x) * Math.abs(x) ** (1 / 1.8);
const identical = (x) => x.slice();
const api = {
  namedColors,
  lin_sRGB,
  gam_sRGB,
  lin_P3: lin_sRGB,
  gam_P3: gam_sRGB,
  XYZ_D50_to_XYZ_D50: identical,
  XYZ_D65_to_XYZ_D65: identical,
  XYZ_D65_to_XYZ_D50: to50,
  XYZ_D50_to_XYZ_D65: to65,
};
function space(label, illuminant, forward, backward, out = label) {
  const daylight = illuminant === D65;
  api[label + "_to_XYZ_D65"] = daylight ? forward : (v) => to65(forward(v));
  api[label + "_to_XYZ_D50"] = daylight ? (v) => to50(forward(v)) : forward;
  api["XYZ_D65_to_" + out] = daylight ? backward : (v) => backward(to50(v));
  api["XYZ_D50_to_" + out] = daylight ? (v) => backward(to65(v)) : backward;
}
// sRGB and Display P3 share a transfer curve. Precompose the white
// adaptation with each set of primaries and skip two temporary triples.
function encodedToXYZ([a, b, c, d, e, f, g, h, i]) {
  return (input) => {
    const r = linearize(input[0]),
      green = linearize(input[1]),
      blue = linearize(input[2]);
    return [
      a * r + b * green + c * blue,
      d * r + e * green + f * blue,
      g * r + h * green + i * blue,
    ];
  };
}
function rgb(label, matrix, linear, gamma, illuminant = D65, out = label) {
  const xyz = transform(matrix),
    from = transform(inverse(matrix));
  space(
    label,
    illuminant,
    (v) => xyz(linear(v)),
    (v) => gamma(from(v)),
    out,
  );
  if (label === "sRGB" || label === "P3") {
    api[label + "_to_XYZ_D65"] = encodedToXYZ(matrix);
    api[label + "_to_XYZ_D50"] = encodedToXYZ(compose(adaptation, matrix));
    space("lin_" + label, illuminant, xyz, from);
    api["lin_" + label + "_to_XYZ"] = xyz;
    api["XYZ_to_lin_" + label] = from;
  }
}
const red = [0.64, 0.33],
  blue = [0.15, 0.06];
rgb("sRGB", primaries(D65, red, [0.3, 0.6], blue), lin_sRGB, gam_sRGB);
rgb(
  "P3",
  primaries(D65, [0.68, 0.32], [0.265, 0.69], blue),
  lin_sRGB,
  gam_sRGB,
);
rgb(
  "a98_RGB",
  primaries(D65, red, [0.21, 0.71], blue),
  channels(power(563 / 256)),
  channels(power(256 / 563)),
);
rgb(
  "rec_2020",
  primaries(D65, [0.708, 0.292], [0.17, 0.797], [0.131, 0.046]),
  channels(power(2.4)),
  channels(power(1 / 2.4)),
);
rgb(
  "ProPhoto_RGB",
  primaries(
    D50,
    [0.734699, 0.265301],
    [0.159597, 0.840403],
    [0.036598, 0.000105],
  ),
  channels(proLinear),
  channels(proEncoded),
  D50,
  "ProPhoto",
);

// CIE Lab's linear toe joins the cube root at 6/29.
const delta = 6 / 29,
  slope = 3 * delta * delta;
const perceptual = (v) => (v > delta ** 3 ? Math.cbrt(v) : v / slope + 4 / 29);
const physical = (u) => (u > delta ? u ** 3 : slope * (u - 4 / 29));
function lab(xyz) {
  const x = perceptual(xyz[0] / D50[0]),
    y = perceptual(xyz[1]),
    z = perceptual(xyz[2] / D50[2]);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function fromLab(v) {
  const y = (v[0] + 16) / 116;
  return [
    D50[0] * physical(y + v[1] / 500),
    physical(y),
    D50[2] * physical(y - v[2] / 200),
  ];
}
const radians = Math.PI / 180;
const wrap = (deg) => (deg < 0 ? deg + 360 : deg);
function polar(v, threshold) {
  const c = Math.hypot(v[1], v[2]);
  return [
    v[0],
    c,
    c <= threshold ? NaN : wrap(Math.atan2(v[2], v[1]) / radians),
  ];
}
function cartesian(v) {
  const angle = v[2] * radians;
  if (v[1] === 0) return [v[0], 0, 0];
  return [v[0], v[1] * Math.cos(angle), v[1] * Math.sin(angle)];
}
space("Lab", D50, fromLab, lab);
space(
  "LCH",
  D50,
  (v) => fromLab(cartesian(v)),
  (v) => polar(lab(v), 0.0015),
);
// Oklab coefficients at the D65 white point, CSS Color 4.
// Store the inverse model only, deriving its two forward bases at load time.
const opponent = [
  1, 0.396337777376175, 0.215803757309914, 1, -0.105561345815659,
  -0.0638541728258133, 1, -0.0894841775298119, -1.29148554801941,
];
const coneXYZ = [
  1.22687987584592, -0.557814994460217, 0.281391045665965, -0.0405757452148008,
  1.11228680328032, -0.0717110580655164, -0.0763729366746601,
  -0.421493332402243, 1.58692401983678,
];
const uncouple = transform(opponent),
  mix = transform(coneXYZ),
  couple = transform(inverse(opponent)),
  unmix = transform(inverse(coneXYZ));
function fromOK(v) {
  const cone = uncouple(v);
  for (let i = 0; i < 3; i++) cone[i] = cone[i] ** 3;
  return mix(cone);
}
function ok(xyz) {
  const cone = unmix(xyz);
  for (let i = 0; i < 3; i++) cone[i] = Math.cbrt(cone[i]);
  return couple(cone);
}
const toPolar = (v) => polar(v, 0.000004);
space("OKLab", D65, fromOK, ok);
space(
  "OKLCH",
  D65,
  (v) => fromOK(cartesian(v)),
  (v) => toPolar(ok(v)),
);
Object.assign(api, {
  OKLab_to_OKLCH: toPolar,
  OKLCH_to_OKLab: cartesian,
  XYZ_to_OKLab: ok,
  OKLab_to_XYZ: fromOK,
});

function tint(hue, low, high) {
  const sector = (((hue % 360) + 360) % 360) / 60;
  const span = high - low;
  const rising = low + span * (sector % 1),
    falling = high - span * (sector % 1);
  switch (Math.floor(sector)) {
    case 0:
      return [high, rising, low];
    case 1:
      return [falling, high, low];
    case 2:
      return [low, high, rising];
    case 3:
      return [low, falling, high];
    case 4:
      return [rising, low, high];
    case 5:
      return [high, low, falling];
    default:
      return high === low ? [low, low, low] : [NaN, NaN, NaN];
  }
}
function fromHsl([h, s, l]) {
  const middle = l / 100,
    offset = (s / 100) * Math.min(middle, 1 - middle);
  return api.sRGB_to_XYZ_D65(tint(h, middle - offset, middle + offset));
}
function fromHwb([h, w, b]) {
  if (w + b >= 100) {
    const neutral = w / (w + b);
    return api.sRGB_to_XYZ_D65([neutral, neutral, neutral]);
  }
  return api.sRGB_to_XYZ_D65(tint(h, w / 100, 1 - b / 100));
}
function cylindrical(xyz, hwb) {
  const [r, g, b] = api.XYZ_D65_to_sRGB(xyz);
  const low = Math.min(r, g, b),
    high = Math.max(r, g, b),
    lightness = (low + high) / 2,
    d = high - low;
  let hue = NaN,
    saturation = 0;
  if (d > 1e-12) {
    hue =
      60 *
      (r === high
        ? (g - b) / d
        : g === high
          ? 2 + (b - r) / d
          : 4 + (r - g) / d);
    if (lightness !== 0 && lightness !== 1)
      saturation = d / (1 - Math.abs(2 * lightness - 1));
    if (saturation < 0) {
      saturation = -saturation;
      hue = (hue + 180) % 360;
    }
    if (saturation <= 1e-5) {
      hue = NaN;
      saturation = 0;
    }
  }
  return hwb
    ? [wrap(hue), low * 100, (1 - high) * 100]
    : [wrap(hue), 100 * saturation, 100 * lightness];
}
space("HSL", D65, fromHsl, (v) => cylindrical(v, false));
space("HWB", D65, fromHwb, (v) => cylindrical(v, true));
function luminance(rgb) {
  return (
    0.2126 * linearize(rgb[0]) +
    0.7152 * linearize(rgb[1]) +
    0.0722 * linearize(rgb[2])
  );
}
function contrast_ratio_wcag_2_1(one, two) {
  const l = luminance(one) + 0.05,
    r = luminance(two) + 0.05;
  return l >= r ? l / r : r / l;
}

const clip = channels((x) => (x < 0 ? 0 : x > 1 ? 1 : x));
const inside = (x) => x >= -0.0001 && x <= 1.0001;
function inGamut(v) {
  return inside(v[0]) && inside(v[1]) && inside(v[2]);
}
// Compare in Cartesian OKLab so hue wraps and missing gray hues do not
// introduce a discontinuity in the perceptual distance.
function distance(left, right) {
  const a = cartesian(left),
    b = cartesian(right);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
function mapGamut(input, encodeColor, decodeColor) {
  const [l, c, h] = input;
  let high = c,
    low = 0,
    result = clip(encodeColor([l, c, h]));
  const threshold = 0.02,
    step = 0.0001;
  if (distance(input, decodeColor(result)) < threshold) return result;
  // Bisect chroma at fixed hue and lightness. Never write a search
  // candidate back to the caller's palette entry.
  for (let i = 0; i < 64 && high - low > step; i++) {
    const mid = (high + low) / 2,
      trial = [l, mid, h];
    const channels = encodeColor(trial);
    result = clip(channels);
    if (inGamut(channels)) {
      low = mid;
      continue;
    }
    const error = distance(trial, decodeColor(result));
    if (error < threshold) {
      if (threshold - error < step) break;
      low = mid;
    } else high = mid;
  }
  return result;
}
// From an interior point the nearest forward RGB face can be found
// independently for each channel. The smallest positive ratio wins.
function boundary(anchor, target) {
  let scale = Infinity;
  for (let k = 0; k < 3; k++) {
    const d = target[k] - anchor[k];
    if (d !== 0) scale = Math.min(scale, ((d > 0 ? 1 : 0) - anchor[k]) / d);
  }
  if (!Number.isFinite(scale) || scale < 0) return;
  return anchor.map((v, k) => v + scale * (target[k] - v));
}
function mapGamutRayTrace(input, toLinear, fromLinear) {
  const [l, c, h] = input;
  if (l <= 0 || l >= 1) return clip(toLinear([l >= 1 ? 1 : 0, 0, 0]));
  let aim = toLinear([l, c, h]);
  // A near miss in linear RGB may still be highly saturated near black.
  if (aim.every((v) => v >= 0 && v <= 1)) return aim;
  let origin = toLinear([l, 0, h]),
    best = aim;
  for (let pass = 0; pass < 4; pass++) {
    const hit = boundary(origin, aim);
    if (!hit) break;
    best = hit;
    if (pass === 3) break;
    if (pass && aim.every((x) => x > 1e-12 && x < 1 - 1e-12)) origin = aim;
    aim = toLinear([l, fromLinear(hit)[1], h]);
  }
  return clip(best);
}
module.exports = Object.assign(api, {
  clip,
  inGamut,
  contrast_ratio_wcag_2_1,
  mapGamut,
  mapGamutRayTrace,
});
