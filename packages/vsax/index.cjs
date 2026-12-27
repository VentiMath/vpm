"use strict";
const { SaxesParser } = require("vsaxes");
const { TextDecoder } = require("node:util");
const XML_ENTITIES = Object.freeze({
  lt: "<",
  gt: ">",
  amp: "&",
  apos: "'",
  quot: '"',
});
const EVENTS = Object.freeze([
  "text",
  "opentagstart",
  "opentag",
  "closetag",
  "attribute",
  "opencdata",
  "cdata",
  "closecdata",
  "comment",
  "processinginstruction",
  "doctype",
  "opennamespace",
  "closenamespace",
  "end",
  "ready",
  "error",
]);

function whitespace(text, options) {
  if (options.trim) text = text.trim();
  return options.normalize ? text.replace(/\s+/g, " ") : text;
}
function declaration(info) {
  let body = 'version="' + info.version + '"';
  if (info.encoding) body += ' encoding="' + info.encoding + '"';
  if (info.standalone) body += ' standalone="' + info.standalone + '"';
  return { name: "xml", body };
}

// Both callers assign callbacks *after* construction. Keep one subscription
// per engine event and dispatch to the currently installed property.
class SAXParser {
  constructor(strict, options = {}) {
    if (strict !== true) throw new TypeError("vsax requires strict XML mode");
    this.strict = true;
    this.opt = { ...options };
    this.error = null;
    this.decoder = null;
    this.start = null;
    this.leading = true;
    this.namespaces = [];
    this.engine = new SaxesParser({ xmlns: !!options.xmlns });
    const engine = this.engine;
    engine.on("error", (error) => {
      this.error = error;
      this.namespaces.length = 0;
      this.start = null;
      if (!this.onerror) throw error;
      this.onerror(error);
    });
    engine.on("ready", () => {
      this.leading = true;
      this.onready?.();
    });
    engine.on("end", () => this.onend?.());
    engine.on("text", (text) => {
      if (this.leading || !this.ontext) return;
      const value = whitespace(text, this.opt);
      if (value) this.ontext(value);
    });
    engine.on("comment", (text) => {
      this.leading = false;
      if (this.oncomment) {
        const value = whitespace(text, this.opt);
        if (value) this.oncomment(value);
      }
    });
    engine.on("cdata", (text) => {
      this.onopencdata?.();
      if (text) this.oncdata?.(text);
      this.onclosecdata?.();
    });
    engine.on("doctype", (value) => {
      this.leading = false;
      this.ondoctype?.(value);
    });
    engine.on("xmldecl", (value) => {
      this.leading = false;
      this.onprocessinginstruction?.(declaration(value));
    });
    engine.on("processinginstruction", ({ target, body }) => {
      this.leading = false;
      this.onprocessinginstruction?.({ name: target, body });
    });
    engine.on("opentagstart", (tag) => {
      this.leading = false;
      if (!this.onopentagstart) return;
      const draft = { name: tag.name, attributes: {} };
      if (options.xmlns) draft.ns = this.namespaces.at(-1)?.scope ?? {};
      this.start = draft;
      this.onopentagstart(draft);
    });
    if (options.xmlns) {
      engine.on("opentag", (tag) => this.openNamespaceTag(tag));
      engine.on("closetag", (tag) => {
        this.onclosetag?.(tag.name);
        const { local } = this.namespaces.pop();
        if (this.onclosenamespace)
          for (const prefix of Object.keys(local))
            this.onclosenamespace({ prefix, uri: local[prefix] });
      });
    } else {
      engine.on("attribute", (attr) => this.onattribute?.(attr));
      engine.on("opentag", (tag) => this.open(tag));
      engine.on("closetag", (tag) => this.onclosetag?.(tag.name));
    }
  }

  open(tag) {
    // elementtree calls attributes.hasOwnProperty directly. Copy data fields
    // (including names like __proto__) without modifying engine-owned state.
    const complete = { ...tag, attributes: { ...tag.attributes } };
    const current = this.start ? Object.assign(this.start, complete) : complete;
    this.start = null;
    this.onopentag?.(current);
  }

  openNamespaceTag(tag) {
    // Wait for the complete start tag. An attribute may use a prefix whose
    // declaration occurs later on the same tag.
    const local = tag.ns,
      parent = this.namespaces.at(-1)?.scope;
    const bindings = Object.keys(local);
    const scope = bindings.length
      ? Object.create(
          parent ?? Object.prototype,
          Object.getOwnPropertyDescriptors(local),
        )
      : (parent ?? {});
    this.namespaces.push({ scope, local });
    for (const prefix of bindings)
      this.onopennamespace?.({ prefix, uri: local[prefix] });
    for (const attr of Object.values(tag.attributes)) {
      if (attr.name === "xmlns") {
        attr.prefix = "xmlns";
        attr.local = "";
      }
      this.onattribute?.(attr);
    }
    this.open({ ...tag, ns: scope });
  }

  get ENTITIES() {
    return this.engine.ENTITIES;
  }
  get line() {
    return this.engine.line - 1;
  }
  get column() {
    return this.engine.column;
  }
  get position() {
    return this.engine.position;
  }

  write(chunk) {
    if (this.error) throw this.error;
    if (chunk === null) return this.close();
    if (typeof chunk === "string") {
      if (this.decoder) {
        this.engine.write(this.decoder.decode());
        this.decoder = null;
      }
      this.engine.write(chunk);
    } else if (chunk instanceof Uint8Array) {
      this.decoder ??= new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      });
      this.engine.write(this.decoder.decode(chunk, { stream: true }));
    } else throw new TypeError("Expected XML text or UTF-8 bytes");
    return this;
  }
  close() {
    if (this.error) throw this.error;
    if (this.decoder) {
      const tail = this.decoder.decode();
      this.decoder = null;
      if (tail) this.engine.write(tail);
    }
    this.engine.close();
    this.leading = true;
    return this;
  }
  // xml2js acknowledges errors before forwarding them. The engine discards
  // the rest of that document and resets at close, never emitting its end.
  resume() {
    this.error = null;
    return this;
  }
}
function parser(strict, options) {
  return new SAXParser(strict, options);
}
module.exports = { parser, SAXParser, EVENTS, XML_ENTITIES };
