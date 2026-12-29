"use strict";
const { space, convert, limit, hue } = require("./spaces.cjs");

const clip = (n) => (n === null ? null : Math.min(1, Math.max(0, n)));
const inside = (v, epsilon = 0) =>
  v.every((n) => n === null || (n >= -epsilon && n <= 1 + epsilon));
const coord = (n) => n === null || Number.isFinite(n);

// Local MINDE in CSS Color 4. Walk toward the neutral with the same
// lightness and hue. Compare each clipped candidate in Cartesian OKLab.
function displayable(target, values) {
  const polar = space("oklch"),
    lab = space("oklab");
  const [l, c, h] = convert(values, target, polar);
  if (l >= 1 || l <= 0) return Array(3).fill(l >= 1 ? 1 : 0);
  if (!Number.isFinite(c)) throw RangeError("Cannot map non-finite chroma");
  let lo = 0,
    hi = c,
    candidate = values;
  // At most 64 bisections, even on extreme input.
  for (let step = 0; ; step++) {
    const clipped = candidate.map(clip);
    if (step === 64 || hi - lo <= 0.0001) return clipped;
    const mid = step === 0 ? c : (lo + hi) / 2;
    if (inside(candidate)) lo = mid;
    else {
      const a = convert(candidate, target, lab),
        b = convert(clipped, target, lab);
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (distance < 0.02) {
        if (step === 0 || 0.02 - distance < 0.0001) return clipped;
        lo = mid;
      } else hi = mid;
    }
    candidate = convert([l, (lo + hi) / 2, h], polar, target);
  }
}

function blend(x, y, t) {
  if (x === null) return y;
  if (y === null) return x;
  return x + (y - x) * t;
}
function mixHue(x, y, t, method) {
  if (method === "raw" || (x === null && y === null)) return blend(x, y, t);
  x ??= y;
  y ??= x;
  x = hue(x);
  y = hue(y);
  const delta = y - x;
  switch (method) {
    case "shorter":
      if (delta > 180) x += 360;
      else if (delta < -180) y += 360;
      break;
    case "longer":
      if (delta > 0 && delta < 180) x += 360;
      else if (delta <= 0 && delta > -180) y += 360;
      break;
    case "decreasing":
      if (delta > 0) x += 360;
      break;
    case "increasing":
      if (delta < 0) y += 360;
      break;
    default:
      throw RangeError("Unsupported hue path");
  }
  return blend(x, y, t);
}
function decimal(n) {
  const places = 5 - Math.max(0, Math.floor(Math.log10(Math.abs(n))) + 1);
  return String(Math.round(n * 10 ** places) / 10 ** places);
}
class Color {
  constructor(input) {
    if (input === null || typeof input !== "object")
      throw TypeError("Expected a structured Sass color");
    const { coords, alpha = 1 } = input;
    this.spaceId = space(input.spaceId ?? input.space).id;
    if (
      !Array.isArray(coords) ||
      coords.length !== 3 ||
      !coord(coords[0]) ||
      !coord(coords[1]) ||
      !coord(coords[2]) ||
      !coord(alpha)
    )
      throw TypeError(
        "Expected three numeric or missing channels and a finite or missing alpha",
      );
    this.coords = coords.slice();
    this.alpha = clip(alpha);
  }
  clone() {
    return new Color(this);
  }
  to(name) {
    const target = space(name);
    return new Color({
      spaceId: target.id,
      coords: convert(this.coords, space(this.spaceId), target),
      alpha: this.alpha,
    });
  }
  get(ref) {
    if (typeof ref === "string") ref = { coordId: ref };
    const target = space(ref.space ?? this.spaceId),
      name = ref.coordId;
    const index = target.channels.findIndex((n) => n === name || n[0] === name);
    if (index < 0) throw new RangeError("Unknown color channel " + name);
    return this.spaceId === target.id
      ? this.coords[index]
      : convert(this.coords, space(this.spaceId), target)[index];
  }
  inGamut(name = this.spaceId, { epsilon = 0.000075 } = {}) {
    const target = limit(space(name));
    return (
      !target ||
      inside(
        this.spaceId === target.id
          ? this.coords
          : convert(this.coords, space(this.spaceId), target),
        epsilon,
      )
    );
  }
  toGamut({ space: name = this.spaceId, method = "css" } = {}) {
    if (method !== "clip" && method !== "css")
      throw RangeError("Unsupported gamut mapping method");
    const origin = space(this.spaceId),
      target = limit(space(name));
    if (!target) return this;
    const values = convert(this.coords, origin, target);
    if (!inside(values)) {
      const result =
        method === "clip" ? values.map(clip) : displayable(target, values);
      this.coords = convert(result, target, origin);
    }
    return this;
  }
  mix(other, t = 0.5, { space: name = "lab", hue: method = "shorter" } = {}) {
    if (!Number.isFinite(t))
      throw new RangeError("Expected a finite color weight");
    const target = space(name);
    const a = this.to(name).toGamut(),
      b = other.to(name).toGamut();
    const coords = a.coords.map((x, i) =>
      target.channels[i] === "hue"
        ? mixHue(x, b.coords[i], t, method)
        : blend(x, b.coords[i], t),
    );
    return new Color({
      spaceId: name,
      coords,
      alpha: blend(this.alpha, other.alpha, t),
    });
  }
  toString({ inGamut = true } = {}) {
    const id = this.spaceId;
    const def = space(id);
    const values =
      inGamut && !this.inGamut() ? this.clone().toGamut().coords : this.coords;
    const rgb = id === "srgb",
      polar = id === "hsl" || id === "hwb",
      lab = ["lab", "lch", "oklab", "oklch"].includes(id);
    const fn = rgb ? "rgb" : polar || lab ? id : "color";
    const components = values.map((x, i) => {
      if (x === null) return "none";
      const scale = rgb || (i === 0 && id.startsWith("ok"));
      const pct = rgb || (polar && i !== 0) || (lab && i === 0);
      return decimal(scale ? x * 100 : x) + (pct ? "%" : "");
    });
    if (fn === "color") components.unshift(def.css);
    if (this.alpha !== 1)
      components.push("/", this.alpha === null ? "none" : decimal(this.alpha));
    return fn + "(" + components.join(" ") + ")";
  }
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Color;
