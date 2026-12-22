"use strict";

const token = /^[!#$%&'*+.^_`|~a-zA-Z0-9-]+$/;
const invalidValue = /[^\t\x20-\x7e\x80-\xff]/;
const js = new Set([
  "application/ecmascript",
  "application/javascript",
  "application/x-ecmascript",
  "application/x-javascript",
  "text/ecmascript",
  "text/javascript",
  "text/jscript",
  "text/livescript",
  "text/x-ecmascript",
  "text/x-javascript",
  ...Array.from({ length: 6 }, (_, n) => "text/javascript1." + n),
]);

function component(input, part) {
  const value = String(input);
  if (!value)
    throw new Error("Invalid " + part + ": must be a non-empty string");
  if (!token.test(value))
    throw new Error(
      "Invalid " +
        part +
        " " +
        value +
        ": must contain only HTTP token code points",
    );
  return value.toLowerCase();
}
function keyOf(input) {
  const key = String(input);
  return token.test(key) ? key.toLowerCase() : key;
}
class MIMETypeParameters {
  #values;
  constructor(values) {
    this.#values = values ?? new Map();
  }
  get size() {
    return this.#values.size;
  }
  get(key) {
    return this.#values.get(keyOf(key));
  }
  has(key) {
    return this.#values.has(keyOf(key));
  }
  delete(key) {
    return this.#values.delete(keyOf(key));
  }
  clear() {
    this.#values.clear();
  }
  set(key, input) {
    const name = String(key),
      value = String(input);
    if (!token.test(name))
      throw new Error(
        "Invalid MIME type parameter name " + JSON.stringify(name),
      );
    if (invalidValue.test(value))
      throw new Error(
        "Invalid MIME type parameter value " + JSON.stringify(value),
      );
    this.#values.set(name.toLowerCase(), value);
    return this;
  }
  keys() {
    return this.#values.keys();
  }
  values() {
    return this.#values.values();
  }
  entries() {
    return this.#values.entries();
  }
  [Symbol.iterator]() {
    return this.entries();
  }
  forEach(fn, receiver) {
    if (typeof fn !== "function") throw new TypeError("Expected a callback");
    for (const [name, value] of this.#values)
      fn.call(receiver, value, name, this);
  }
}
function space(c) {
  return c === 32 || c === 9 || c === 10 || c === 13;
}
function trimEndAt(text, end) {
  while (end && space(text.charCodeAt(end - 1))) end--;
  return end;
}
// Each pass consumes one field, including its closing semicolon if present.
// A quoted value can contain both semicolons and escaped quotes.
function fields(text, pos, end) {
  let map;
  while (pos < end) {
    while (pos < end && space(text.charCodeAt(pos))) pos++;
    const from = pos;
    while (pos < end && text[pos] !== "=" && text[pos] !== ";") pos++;
    if (pos === end) break;
    const key = text.slice(from, pos);
    if (text[pos++] !== "=") continue;
    let value;
    if (text[pos] === '"') {
      let begin = ++pos;
      const parts = [];
      while (pos < end && text[pos] !== '"') {
        if (text[pos] === "\\" && pos + 1 < end) {
          parts.push(text.slice(begin, pos));
          begin = ++pos;
        }
        pos++;
      }
      parts.push(text.slice(begin, pos));
      value = parts.join("");
      while (pos < end && text[pos] !== ";") pos++;
    } else {
      const begin = pos;
      while (pos < end && text[pos] !== ";") pos++;
      let stop = pos;
      while (stop > begin && space(text.charCodeAt(stop - 1))) stop--;
      value = text.slice(begin, stop);
      if (!value) {
        pos++;
        continue;
      }
    }
    pos++;
    if (!token.test(key) || invalidValue.test(value)) continue;
    const name = key.toLowerCase();
    map ??= new Map();
    if (!map.has(name)) map.set(name, value);
  }
  return map && new MIMETypeParameters(map);
}

class MIMEType {
  #type;
  #subtype;
  #params;
  constructor(input) {
    const text = typeof input === "string" ? input : String(input);
    const slash = text.indexOf("/");
    let start = 0;
    while (start < slash && space(text.charCodeAt(start))) start++;
    const semi = text.indexOf(";", slash + 1);
    const end = trimEndAt(text, text.length);
    const type = text.slice(start, slash);
    const subtype = text.slice(
      slash + 1,
      semi < 0 ? end : trimEndAt(text, semi),
    );
    if (slash < 1 || !token.test(type) || !token.test(subtype))
      throw new Error('Could not parse MIME type string "' + text + '"');
    this.#type = type.toLowerCase();
    this.#subtype = subtype.toLowerCase();
    if (semi >= 0) this.#params = fields(text, semi + 1, end);
  }
  static parse(text) {
    try {
      return new MIMEType(text);
    } catch {
      return null;
    }
  }
  get type() {
    return this.#type;
  }
  set type(v) {
    this.#type = component(v, "type");
  }
  get subtype() {
    return this.#subtype;
  }
  set subtype(v) {
    this.#subtype = component(v, "subtype");
  }
  get essence() {
    return this.#type + "/" + this.#subtype;
  }
  get parameters() {
    return (this.#params ??= new MIMETypeParameters());
  }
  isHTML() {
    return this.#type === "text" && this.#subtype === "html";
  }
  isXML() {
    return (
      this.#subtype.endsWith("+xml") ||
      (this.#subtype === "xml" &&
        (this.#type === "application" || this.#type === "text"))
    );
  }
  isJavaScript(options) {
    return (
      !(options?.prohibitParameters && this.#params?.size) &&
      js.has(this.essence)
    );
  }
  toString() {
    let result = this.essence;
    if (this.#params)
      for (const [key, value] of this.#params) {
        result += ";" + key + "=";
        result += token.test(value)
          ? value
          : '"' + value.replace(/["\\]/g, "\\$&") + '"';
      }
    return result;
  }
}
module.exports = MIMEType;
module.exports.MIMEType = MIMEType;
