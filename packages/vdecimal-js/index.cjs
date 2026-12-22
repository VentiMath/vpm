"use strict";

// Each finite value is an integer coefficient scaled by 10 ** exponent.
// Input parsing and snapping are exact. Arithmetic rounds once, after
// alignment, to decimal.js's default 20 significant digits.
const places = 20;
const limit = 4096;
const precision = 10n ** BigInt(places);
const small = Array.from({ length: 23 }, (_, i) => 10n ** BigInt(i));
const power = (n) => small[n] ?? 10n ** BigInt(n);
const abs = (n) => (n < 0n ? -n : n);
const literal = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?$/i;
function checkScale(e) {
  if (!Number.isInteger(e) || Math.abs(e) > limit)
    throw new RangeError("Decimal scale exceeds the input arithmetic limit");
}
function outward(mode, negative, whole, remainder, step) {
  if (remainder === 0n) return false;
  if (mode === 0) return true;
  if (mode === 1) return false;
  if (mode === 2) return !negative;
  if (mode === 3) return negative;
  const doubled = remainder * 2n;
  if (doubled !== step) return doubled > step;
  return (
    mode === 4 ||
    (mode === 6 && whole % 2n !== 0n) ||
    (mode === 7 && !negative) ||
    (mode === 8 && negative)
  );
}
class Decimal {
  #c;
  #e = 0;
  #negativeZero = false;
  constructor(value) {
    if (typeof value === "number") {
      if (Number.isSafeInteger(value)) {
        this.#c = BigInt(value);
        this.#negativeZero = Object.is(value, -0);
        return;
      }
      if (!Number.isFinite(value)) {
        this.#c = value;
        return;
      }
      value = String(value);
    } else if (value instanceof Decimal) {
      this.#c = value.#c;
      this.#e = value.#e;
      this.#negativeZero = value.#negativeZero;
      return;
    } else if (typeof value === "bigint") {
      if (abs(value).toString().length > limit)
        throw new RangeError("Decimal input is too long");
      this.#c = value;
      return;
    }
    if (typeof value !== "string")
      throw new TypeError("Expected a decimal value");
    if (value.length > limit) throw new RangeError("Decimal input is too long");
    if (/^[+-]?(Infinity|NaN)$/.test(value)) {
      this.#c = Number(value);
      return;
    }
    const match = literal.exec(value);
    if (!match) throw new TypeError("Invalid decimal literal");
    const [, sign, digits, exponent] = match;
    const dot = digits.indexOf(".");
    const scale =
      Number(exponent ?? 0) - (dot < 0 ? 0 : digits.length - 1 - dot);
    checkScale(scale);
    this.#c = BigInt(sign + digits.replace(".", ""));
    this.#negativeZero = sign === "-" && this.#c === 0n;
    if (this.#c !== 0n) this.#e = scale;
  }
  static #of(value) {
    return value instanceof Decimal ? value : new Decimal(value);
  }
  static #make(c, e, negativeZero = false, round = true) {
    const out = new Decimal(0);
    if (c === 0n) {
      out.#negativeZero = negativeZero;
      return out;
    }
    if (c >= precision || c <= -precision) {
      const m = abs(c);
      const count = m.toString().length;
      if (round) {
        const drop = count - places;
        const divisor = power(drop);
        c = ((m + divisor / 2n) / divisor) * (c < 0n ? -1n : 1n);
        e += drop;
      } else if (count > limit)
        throw new RangeError("Decimal result is too long");
    }
    checkScale(e);
    out.#c = c;
    out.#e = e;
    return out;
  }
  #aligned(e) {
    return this.#e === e ? this.#c : this.#c * power(this.#e - e);
  }
  #negative() {
    return this.#negativeZero || this.#c < 0;
  }
  #special() {
    return typeof this.#c === "number";
  }
  // Keep finite magnitudes finite for operations involving infinity.
  #signValue() {
    return this.#special()
      ? this.#c
      : this.#c === 0n
        ? this.toNumber()
        : this.#c < 0n
          ? -1
          : 1;
  }
  #sum(value, subtract) {
    const b = Decimal.#of(value);
    if (this.#special() || b.#special())
      return new Decimal(
        this.#signValue() + (subtract ? -b.#signValue() : b.#signValue()),
      );
    const e = Math.min(this.#e, b.#e);
    const a = this.#aligned(e),
      v = b.#aligned(e);
    const negativeZero =
      this.#negativeZero && b.#c === 0n && b.#negativeZero !== subtract;
    return Decimal.#make(subtract ? a - v : a + v, e, negativeZero);
  }
  add(value) {
    return this.#sum(value, false);
  }
  minus(value) {
    return this.#sum(value, true);
  }
  mul(value) {
    const b = Decimal.#of(value);
    if (this.#special() || b.#special())
      return new Decimal(this.#signValue() * b.#signValue());
    return Decimal.#make(
      this.#c * b.#c,
      this.#e + b.#e,
      this.#negative() !== b.#negative(),
    );
  }
  neg() {
    if (this.#special()) return new Decimal(-this.#c);
    return Decimal.#make(-this.#c, this.#e, !this.#negativeZero, false);
  }
  modulo(value) {
    const b = Decimal.#of(value);
    if (this.#special() || Number.isNaN(b.#c) || b.#c === 0n)
      return new Decimal(NaN);
    if (b.#special() || this.#c === 0n)
      return Decimal.#make(this.#c, this.#e, this.#negativeZero);
    const e = Math.min(this.#e, b.#e);
    return Decimal.#make(this.#aligned(e) % b.#aligned(e), e);
  }
  toNearest(step = 1, mode = 4) {
    if (!Number.isInteger(mode) || mode < 0 || mode > 8)
      throw new RangeError("Invalid rounding mode");
    const b = Decimal.#of(step);
    if (Number.isNaN(this.#c) || Number.isNaN(b.#c)) return new Decimal(NaN);
    const negative = this.#negative();
    if (this.#special() || b.#special())
      return new Decimal(negative ? -Infinity : Infinity);
    if (!b.#c) return new Decimal(negative ? -0 : 0);
    const e = Math.min(this.#e, b.#e);
    const units = abs(this.#aligned(e)),
      stride = abs(b.#aligned(e));
    let whole = units / stride;
    // Directed rounding applies to the signed quotient, before scaling.
    if (
      outward(mode, negative !== b.#negative(), whole, units % stride, stride)
    )
      whole++;
    const snapped = whole * abs(b.#c);
    return Decimal.#make(negative ? -snapped : snapped, b.#e, negative, false);
  }
  isZero() {
    return this.#c === 0n;
  }
  #compare(value) {
    const b = Decimal.#of(value);
    if (this.#special() || b.#special()) {
      const l = this.#signValue(),
        r = b.#signValue();
      return l === r ? 0 : l - r;
    }
    const e = Math.min(this.#e, b.#e);
    const l = this.#aligned(e),
      r = b.#aligned(e);
    return l === r ? 0 : l < r ? -1 : 1;
  }
  lt(value) {
    return this.#compare(value) < 0;
  }
  gt(value) {
    return this.#compare(value) > 0;
  }
  toNumber() {
    if (this.#negativeZero) return -0;
    return this.#e === 0 ? Number(this.#c) : Number(this.#c + "e" + this.#e);
  }
  toString() {
    if (this.#special() || this.#c === 0n) return String(this.#c);
    const full = abs(this.#c).toString(),
      point = full.length + this.#e;
    let last = full.length;
    while (full[last - 1] === "0") last--;
    const digits = full.slice(0, last);
    const sign = this.#c < 0n ? "-" : "";
    if (point <= -6 || point > 21) {
      const mantissa =
        digits.length === 1 ? digits : digits[0] + "." + digits.slice(1);
      return sign + mantissa + "e" + (point > 0 ? "+" : "") + (point - 1);
    }
    if (point <= 0) return sign + "0." + "0".repeat(-point) + digits;
    if (point >= last) return sign + digits.padEnd(point, "0");
    return sign + digits.slice(0, point) + "." + digits.slice(point);
  }
  valueOf() {
    return this.#negativeZero ? "-0" : this.toString();
  }
  toJSON() {
    return this.valueOf();
  }
  static add(a, b) {
    return Decimal.#of(a).add(b);
  }
  static mul(a, b) {
    return Decimal.#of(a).mul(b);
  }
}
Object.assign(Decimal, {
  ROUND_UP: 0,
  ROUND_DOWN: 1,
  ROUND_CEIL: 2,
  ROUND_FLOOR: 3,
  ROUND_HALF_UP: 4,
  ROUND_HALF_DOWN: 5,
  ROUND_HALF_EVEN: 6,
  ROUND_HALF_CEIL: 7,
  ROUND_HALF_FLOOR: 8,
});
module.exports = Decimal;
module.exports.default = Decimal;
module.exports.Decimal = Decimal;
