"use strict";
const {
  XML_1_0: { ED5: xml },
  XML_1_1: { ED2: xml11 },
  XMLNS_1_0: { ED3: ns },
} = require("vxmlchars");
const EVENTS =
  "xmldecl text processinginstruction doctype comment opentagstart attribute opentag closetag cdata error end ready".split(
    " ",
  );
const XML = "http://www.w3.org/XML/1998/namespace",
  XMLNS = "http://www.w3.org/2000/xmlns/";
const blank = /^[ \t\n]*$/;
const declaration =
  /^xml[ \t\n]+version[ \t\n]*=[ \t\n]*(["'])(1\.[01])\1(?:[ \t\n]+encoding[ \t\n]*=[ \t\n]*(["'])([A-Za-z][\w.-]*)\3)?(?:[ \t\n]+standalone[ \t\n]*=[ \t\n]*(["'])(yes|no)\5)?[ \t\n]*$/;
const dict = () => Object.create(null);
class XmlError extends Error {}
class SaxesParser {
  constructor(options = {}) {
    this.opt = options;
    this.handlers = dict();
    this.reset();
  }
  reset() {
    this.stack = [];
    this.bindings = Object.assign(dict(), this.opt.additionalNamespaces, {
      xml: XML,
      xmlns: XMLNS,
    });
    this.ENTITIES = Object.assign(dict(), {
      amp: "&",
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'",
    });
    this.version = this.opt.defaultXMLVersion || "1.0";
    this.line = 1;
    this.column = 0;
    this.position = 0;
    this.root = false;
    this.dtd = false;
    this.failed = false;
    this.bom = true;
    this.buffer = "";
    this.cursor = 0;
    this.quote = "";
    this.depth = 0;
    this.inComment = false;
  }
  on(name, fn) {
    this.handlers[name] = fn;
  }
  off(name) {
    delete this.handlers[name];
  }
  emit(name, value) {
    this.handlers[name]?.call(this, value);
  }
  bad(reason) {
    throw new XmlError(
      (this.opt.fileName ? this.opt.fileName + ":" : "") +
        this.line +
        ":" +
        this.column +
        ": " +
        reason,
    );
  }
  close() {
    return this.write(null);
  }
  write(chunk) {
    const final = chunk === null;
    if (this.failed) {
      if (final) this.reset();
      return this;
    }
    if (!final) this.buffer += String(chunk);
    if (this.bom && this.buffer) {
      this.bom = false;
      if (this.buffer[0] === "\uFEFF") this.buffer = this.buffer.slice(1);
    }
    try {
      const s = this.buffer;
      let start = 0;
      while (start < s.length) {
        const markup = s[start] === "<";
        let end = markup
          ? this.tagEnd(s, start)
          : s.indexOf("<", start + this.cursor);
        if (end < 0) {
          if (!markup) this.cursor = s.length - start;
          if (!final) break;
          if (markup) this.bad("incomplete markup");
          end = s.length;
        }
        this.cursor = 0;
        const raw = s.slice(start, end);
        const modern = this.version === "1.1";
        const value = modern
          ? raw.replace(/\r[\n\x85]?|[\x85\u2028]/g, "\n")
          : raw.replace(/\r\n?/g, "\n");
        if (/[^\t\n\x20-\uD7FF\uE000-\uFFFD]/.test(value) || modern) {
          for (const ch of value)
            if (
              !(modern ? xml11.isCharAndNotRestricted : xml.isChar)(
                ch.codePointAt(0),
              )
            )
              this.bad("invalid XML character");
        }
        if (markup) this.markup(value);
        else {
          if (!this.stack.length && !this.opt.fragment && !blank.test(value))
            this.bad("text outside root");
          if (value.includes("]]>")) this.bad("unexpected CDATA end");
          this.emit("text", this.decode(value));
        }
        this.position += raw.length;
        let from = 0;
        for (
          let i = value.indexOf("\n");
          i >= 0;
          i = value.indexOf("\n", from)
        ) {
          this.line++;
          this.column = 0;
          from = i + 1;
        }
        this.column += value.length - from;
        start = end;
      }
      this.buffer = s.slice(start);
      if (final) {
        if (this.stack.length) this.bad("unclosed element");
        if (!this.root && !this.opt.fragment) this.bad("missing root");
        this.emit("end");
        this.reset();
        this.emit("ready");
      }
    } catch (e) {
      if (!(e instanceof XmlError) || !this.handlers.error) throw e;
      this.failed = true;
      this.buffer = "";
      this.stack = [];
      this.emit("error", e);
      if (final) this.reset();
    }
    return this;
  }
  // Resume inside the unfinished token. A greater-than sign inside an attribute,
  // DTD literal, comment or processing instruction is data.
  tagEnd(s, start) {
    if (s.length - start < 2) return -1;
    const bang = s[start + 1] === "!";
    let stop;
    if (s[start + 1] === "?") stop = "?>";
    if (bang) {
      if (s.startsWith("<!--", start)) stop = "-->";
      else if (s.startsWith("<![CDATA[", start)) stop = "]]>";
      else if (!s.startsWith("<!DOCTYPE", start)) {
        if (s.length - start < 9) return -1;
        this.bad("unknown declaration");
      }
    }
    if (stop) {
      const i = s.indexOf(
        stop,
        start +
          Math.max(this.cursor, stop === "?>" ? 2 : stop === "-->" ? 4 : 9),
      );
      if (i === -1) {
        this.cursor = s.length - start - stop.length + 1;
        return -1;
      }
      return i + stop.length;
    }
    for (let i = start + (this.cursor || 1); i < s.length; i++) {
      const c = s[i];
      if (this.quote) {
        if (c === this.quote) this.quote = "";
        continue;
      }
      if (this.inComment) {
        if (c === ">" && s.slice(i - 2, i) === "--") this.inComment = false;
        continue;
      }
      if (c === '"' || c === "'") this.quote = c;
      else if (bang && c === "<") {
        if (i + 4 > s.length) {
          this.cursor = i - start;
          return -1;
        }
        if (s.startsWith("<!--", i)) this.inComment = true;
      } else if (bang && c === "[") this.depth++;
      else if (bang && c === "]") {
        if (--this.depth < 0) this.bad("unexpected ]");
      } else if (c === ">" && !this.depth) return i + 1;
    }
    this.cursor = s.length - start;
    return -1;
  }
  decode(s) {
    if (!s.includes("&")) return s;
    return s.replace(/&([^&;]*)(;?)/g, (_, key, term) => {
      if (!term) this.bad("unterminated reference");
      if (key[0] !== "#") {
        if (!Object.hasOwn(this.ENTITIES, key)) this.bad("undefined entity");
        return this.ENTITIES[key];
      }
      if (!/^#(?:x[a-fA-F0-9]+|[0-9]+)$/.test(key))
        this.bad("invalid character reference");
      const n =
        key[1] === "x" ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      if (!(this.version === "1.1" ? xml11 : xml).isChar(n))
        this.bad("invalid character reference");
      return String.fromCodePoint(n);
    });
  }
  markup(s) {
    if (s.startsWith("</")) {
      const name = s.slice(2, -1).replace(/[ \t\n]+$/, "");
      if (name !== this.stack.at(-1)?.tag.name)
        this.bad("unmatched closing tag " + name);
      this.pop();
      return;
    }
    if (s.startsWith("<!--")) {
      const c = s.slice(4, -3);
      if (c.includes("--") || c.endsWith("-")) this.bad("invalid comment");
      return this.emit("comment", c);
    }
    if (s.startsWith("<![CDATA[")) {
      if (!this.stack.length && !this.opt.fragment)
        this.bad("CDATA outside root");
      return this.emit("cdata", s.slice(9, -3));
    }
    if (s.startsWith("<!DOCTYPE")) {
      if (
        this.dtd ||
        this.root ||
        this.opt.fragment ||
        !/^<!DOCTYPE[ \n\t]+[^ \n\t>]/.test(s)
      )
        this.bad("invalid doctype");
      this.dtd = true;
      return this.emit("doctype", s.slice(9, -1));
    }
    if (s.startsWith("<?")) {
      const instruction = s.slice(2, -2),
        target = instruction.split(/[ \n\t]/, 1)[0];
      if (!(this.opt.xmlns ? ns.NC_NAME_RE : xml.NAME_RE).test(target))
        this.bad("invalid instruction");
      if (target.toLowerCase() === "xml") {
        const m = declaration.exec(instruction);
        if (!m || this.position || this.opt.fragment)
          this.bad("invalid XML declaration");
        if (!this.opt.forceXMLVersion) this.version = m[2];
        return this.emit("xmldecl", {
          version: m[2],
          encoding: m[4],
          standalone: m[6],
        });
      }
      return this.emit("processinginstruction", {
        target,
        body: instruction.slice(target.length).replace(/^[ \t\n]+/, ""),
      });
    }
    this.open(s);
  }
  qualified(name) {
    const colon = name.indexOf(":"),
      local = name.slice(colon + 1),
      prefix = colon < 0 ? "" : name.slice(0, colon);
    if (
      !ns.NC_NAME_RE.test(local) ||
      (colon >= 0 && !ns.NC_NAME_RE.test(prefix))
    )
      this.bad("invalid QName");
    return { prefix, local };
  }
  resolve(prefix) {
    const uri = this.bindings[prefix] ?? this.opt.resolvePrefix?.(prefix);
    if (prefix && !uri) this.bad("unbound prefix " + prefix);
    return uri || "";
  }
  open(s) {
    if (!this.stack.length && this.root && !this.opt.fragment)
      this.bad("multiple roots");
    this.root = true;
    const single = s.at(-2) === "/",
      end = s.length - (single ? 2 : 1);
    const name = /^<([^ \t\n/>]+)/.exec(s)?.[1];
    if (!name || !xml.NAME_RE.test(name)) this.bad("invalid tag name");
    const attributes = dict(),
      tag = { name, attributes },
      namespaced = this.opt.xmlns;
    if (namespaced) tag.ns = dict();
    this.emit("opentagstart", tag);
    const restore = [];
    const attr =
      /[ \t\n]+([^ \t\n=/>]+)[ \t\n]*=[ \t\n]*(?:"([^"<]*)"|'([^'<]*)')/y;
    let pos = name.length + 1;
    while (pos < end) {
      attr.lastIndex = pos;
      const m = attr.exec(s);
      if (!m) {
        if (!blank.test(s.slice(pos, end))) this.bad("malformed attribute");
        break;
      }
      pos = attr.lastIndex;
      const key = m[1];
      if (!xml.NAME_RE.test(key) || Object.hasOwn(attributes, key))
        this.bad("invalid or duplicate attribute");
      const value = this.decode((m[2] ?? m[3]).replace(/[\t\n]/g, " "));
      if (!namespaced) {
        attributes[key] = value;
        this.emit("attribute", { name: key, value });
        continue;
      }
      const a = { name: key, ...this.qualified(key), value };
      attributes[key] = a;
      this.emit("attribute", a);
      if (key === "xmlns" || a.prefix === "xmlns") {
        const prefix = key === "xmlns" ? "" : a.local;
        if (
          prefix === "xmlns" ||
          value === XMLNS ||
          (prefix === "xml") !== (value === XML) ||
          (prefix && !value && this.version === "1.0")
        )
          this.bad("invalid namespace binding");
        tag.ns[prefix] = value;
        restore.push([prefix, this.bindings[prefix]]);
        this.bindings[prefix] = value;
      }
    }
    if (namespaced) {
      Object.assign(tag, this.qualified(name));
      if (tag.prefix === "xmlns") this.bad("reserved prefix");
      tag.uri = this.resolve(tag.prefix);
      const seen = new Set();
      for (const a of Object.values(attributes)) {
        a.uri =
          a.name === "xmlns" ? XMLNS : a.prefix ? this.resolve(a.prefix) : "";
        const expanded = a.uri + "\0" + a.local;
        if (seen.has(expanded)) this.bad("duplicate expanded attribute");
        seen.add(expanded);
      }
    }
    tag.isSelfClosing = single;
    this.stack.push({ tag, restore });
    this.emit("opentag", tag);
    if (single) this.pop();
  }
  pop() {
    const { tag, restore } = this.stack.pop();
    this.emit("closetag", tag);
    for (const [key, value] of restore) {
      if (value === undefined) delete this.bindings[key];
      else this.bindings[key] = value;
    }
  }
}
module.exports = { SaxesParser, EVENTS };
