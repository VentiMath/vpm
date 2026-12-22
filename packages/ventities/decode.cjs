"use strict";
const names = require("./names.json");
const xml = { "lt;": "<", "gt;": ">", "apos;": "'", "amp;": "&", "quot;": '"' };
const htmlDecodeTree = Symbol("html"),
  xmlDecodeTree = Symbol("xml");
const DecodingMode = Object.freeze({
  Legacy: 0,
  Strict: 1,
  Attribute: 2,
  0: "Legacy",
  1: "Strict",
  2: "Attribute",
});
// HTML redirects the C1 range to the historical Windows characters.
const c1 = "€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8dŽ\x8f\x90‘’“”•–—˜™š›œ\x9džŸ";
function replaceCodePointXML(cp) {
  return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)
    ? 0xfffd
    : cp;
}
function replaceCodePoint(cp) {
  return cp >= 128 && cp < 160
    ? c1.charCodeAt(cp - 128)
    : replaceCodePointXML(cp);
}
function digit(c) {
  if (c >= 48 && c <= 57) return c - 48;
  const a = c | 32;
  return a >= 97 && a <= 102 ? a - 87 : 16;
}
function alnum(c) {
  return (c >= 48 && c <= 57) || ((c | 32) >= 97 && (c | 32) <= 122);
}
class EntityDecoder {
  constructor(tree, emit, errors) {
    this.xml = tree === xmlDecodeTree;
    this.emit = emit;
    this.errors = errors;
  }
  startEntity(mode) {
    this.mode = mode;
    this.token = "";
    this.radix = 0;
    this.count = 0;
    this.value = 0;
  }
  write(input, offset = 0) {
    for (let i = offset; i < input.length; i++) {
      const c = input.charCodeAt(i);
      if (this.radix) {
        if (this.radix === 1) {
          if ((c | 32) === 120) {
            this.radix = 16;
            continue;
          }
          this.radix = 10;
        }
        const d = digit(c);
        if (d >= this.radix) return this.number(c === 59);
        this.value = this.value * this.radix + d;
        this.count++;
        continue;
      }
      if (!this.token && c === 35) {
        this.radix = 1;
        continue;
      }
      if (!alnum(c) || this.token.length === 31) return this.named(c);
      this.token += input[i];
    }
    return -1;
  }
  end() {
    return this.radix ? this.number(false) : this.named(-1);
  }
  number(semicolon) {
    const prefix = this.radix === 16 ? 3 : 2;
    if (!this.count) {
      this.errors?.absenceOfDigitsInNumericCharacterReference(prefix);
      return 0;
    }
    if (!semicolon && (this.mode === 1 || this.xml)) return 0;
    const n = prefix + this.count + Number(semicolon);
    this.emit(
      this.xml ? replaceCodePointXML(this.value) : replaceCodePoint(this.value),
      n,
    );
    if (!semicolon) this.errors?.missingSemicolonAfterCharacterReference();
    this.errors?.validateNumericCharacterReference(this.value);
    return n;
  }
  named(next) {
    const t = this.token,
      table = this.xml ? xml : names;
    if (next === 59 && Object.hasOwn(table, t + ";")) {
      const n = t.length + 2;
      for (const ch of table[t + ";"]) this.emit(ch.codePointAt(0), n);
      return n;
    }
    if (this.mode === 1 || this.xml) return 0;
    // Only the 106 historical names without semicolons can match a prefix.
    for (let i = Math.min(t.length, 6); i > 0; i--) {
      const k = t.slice(0, i);
      if (!Object.hasOwn(names, k)) continue;
      if (this.mode === 2 && (i < t.length || next === 61 || alnum(next)))
        return 0;
      this.emit(names[k].codePointAt(0), i + 1);
      this.errors?.missingSemicolonAfterCharacterReference();
      return i + 1;
    }
    return 0;
  }
}
class HtmlEntityDecoder extends EntityDecoder {
  constructor(emit, errors) {
    super(htmlDecodeTree, emit, errors);
  }
}
class XmlEntityDecoder extends EntityDecoder {
  constructor(emit, errors) {
    super(xmlDecodeTree, emit, errors);
  }
}
function read(s, mode, tree) {
  let i = s.indexOf("&");
  if (i < 0) return s;
  let result = "",
    from = 0;
  const decoder = new EntityDecoder(tree, (cp) => {
    result += String.fromCodePoint(cp);
  });
  while (i >= 0) {
    result += s.slice(from, i);
    decoder.startEntity(mode);
    let n = decoder.write(s, i + 1);
    if (n < 0) n = decoder.end();
    if (!n) result += "&";
    from = i + (n || 1);
    i = s.indexOf("&", from);
  }
  return result + s.slice(from);
}
const decodeHTML = (s, mode = 0) => read(s, mode, htmlDecodeTree),
  decodeHTMLStrict = (s) => decodeHTML(s, 1),
  decodeHTMLAttribute = (s) => decodeHTML(s, 2),
  decodeXML = (s) => read(s, 1, xmlDecodeTree);
module.exports = {
  decodeHTML,
  decodeHTMLStrict,
  decodeHTMLAttribute,
  decodeXML,
  DecodingMode,
  EntityDecoder,
  HtmlEntityDecoder,
  XmlEntityDecoder,
  htmlDecodeTree,
  xmlDecodeTree,
  replaceCodePoint,
  replaceCodePointXML,
};
