"use strict";
const { parser } = require("vsax");
const { create } = require("vxmlbuilder");
const { EventEmitter } = require("node:events");
const { TextDecoder } = require("node:util");

function put(target, name, value) {
  if (name === "__proto__")
    Object.defineProperty(target, name, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  else target[name] = value;
}
function group(target, name, value, arrays) {
  if (!Object.hasOwn(target, name)) put(target, name, arrays ? [value] : value);
  else if (Array.isArray(target[name])) target[name].push(value);
  else put(target, name, [target[name], value]);
}

// Capacitor reads two views of a plist. Grouped keys allow direct lookup,
// while the ordered view preserves pairs such as <key>... followed by <array>.
function reader(o) {
  const attr = o.attrkey ?? "$",
    text = o.charkey ?? "_",
    child = o.childkey ?? "$$";
  const ordered = o.explicitChildren && o.preserveChildrenOrder;
  const nested = o.explicitChildren && !ordered;
  const sax = parser(true, { xmlns: !!o.xmlns });
  const stack = [];
  let result;
  sax.onopentag = (tag) => {
    const attrs =
      !o.ignoreAttrs && Object.keys(tag.attributes).length
        ? tag.attributes
        : null;
    const fields = {};
    if (o.xmlns) put(fields, attr + "ns", { uri: tag.uri, local: tag.local });
    stack.push({
      name: tag.name,
      attrs,
      fields,
      raw: "",
      literal: false,
      sequence: null,
    });
  };
  sax.ontext = (value) => {
    const item = stack.at(-1);
    if (item) item.raw += value;
  };
  sax.oncdata = (value) => {
    const item = stack.at(-1);
    item.raw += value;
    item.literal = true;
  };
  sax.onclosetag = () => {
    const { name, attrs, fields, raw, literal, sequence } = stack.pop();
    const parent = stack.at(-1);
    const hasText = literal || /\S/.test(raw);
    let value = raw;
    if (o.trim) value = value.trim();
    if (o.normalize) value = value.replace(/\s{2,}/g, " ").trim();
    const children = Object.keys(fields).length !== 0;
    const leaf = !attrs && !children;
    const entry = {};
    if (hasText && !nested) put(entry, text, value);
    if (attrs) put(entry, attr, attrs);
    if (nested) {
      if (hasText) put(entry, text, value);
      if (children) put(entry, child, fields);
    } else {
      if (ordered) entry["#name"] = name;
      if (sequence) put(entry, child, sequence);
      for (const key of Object.keys(fields)) put(entry, key, fields[key]);
    }
    if (ordered && parent) {
      (parent.sequence ??= []).push(entry);
    }
    let named = entry;
    if (!(ordered && !parent)) {
      if (leaf && hasText && !o.explicitCharkey) named = value;
      else if (ordered) {
        const { "#name": _label, ...withoutName } = entry;
        named = withoutName;
      } else if (leaf && !hasText) {
        const empty = o.emptyTag;
        named =
          typeof empty === "function"
            ? empty()
            : empty === undefined || empty === ""
              ? raw
              : empty;
      }
    }
    if (parent) group(parent.fields, name, named, o.explicitArray !== false);
    else result = o.explicitRoot === false ? named : { [name]: named };
  };
  // Do not deliver on root close. The last chunk may contain illegal text
  // or a second document element.
  return {
    write: (chunk) => sax.write(chunk),
    finish() {
      sax.close();
      return result;
    },
  };
}

class Parser extends EventEmitter {
  constructor(options = {}) {
    super();
    this.options = { ...options };
    if (options.strict === false)
      throw new TypeError("Only strict XML is supported");
    if (
      options.async &&
      (!Number.isSafeInteger(options.chunkSize ?? 10000) ||
        (options.chunkSize ?? 10000) < 1)
    )
      throw new RangeError("Invalid XML chunk size");
  }
  parseString(input, callback) {
    const o = this.options;
    const report = (err, result) => {
      if (callback) return callback(err, result);
      if (err) this.emit("error", err);
      else this.emit("end", result);
    };
    let source,
      decoder,
      offset = 0;
    const run = () => {
      let result;
      try {
        if (source === undefined) {
          source =
            typeof input === "string"
              ? input
              : new TextDecoder("utf-8", { fatal: true }).decode(input);
          if (!source.trim()) result = null;
          else decoder = reader(o);
        }
        if (decoder) {
          if (o.async) {
            const end = offset + (o.chunkSize ?? 10000);
            decoder.write(source.slice(offset, end));
            offset = end;
            if (offset < source.length) {
              setImmediate(run);
              return;
            }
          } else decoder.write(source);
          result = decoder.finish();
        }
      } catch (error) {
        report(error);
        return;
      }
      // A consumer exception must propagate once, outside the decoding catch.
      report(null, result);
    };
    if (o.async) setImmediate(run);
    else run();
  }
  parseStringPromise(input) {
    return new Promise((resolve, reject) =>
      this.parseString(input, (err, value) =>
        err ? reject(err) : resolve(value),
      ),
    );
  }
}
function parseString(input, options, callback) {
  if (typeof options === "function")
    return new Parser().parseString(input, options);
  return new Parser(options).parseString(input, callback);
}
function parseStringPromise(input, options) {
  return new Parser(options).parseStringPromise(input);
}

function writeValue(root, input, o) {
  const attr = o.attrkey ?? "$",
    text = o.charkey ?? "_";
  const stack = [],
    active = new Set();
  function scalar(node, value) {
    if (value == null) return;
    const string = String(value);
    if (o.cdata && /[<>&]/.test(string))
      node.raw(
        "<![CDATA[" + string.replaceAll("]]>", "]]]]><![CDATA[>") + "]]>",
      );
    else node.txt(string);
  }
  function enter(node, value) {
    if (value === null || typeof value !== "object") {
      scalar(node, value);
      return;
    }
    if (active.has(value)) throw new TypeError("Circular XML object");
    if (Array.isArray(value))
      throw new TypeError("Arrays need a named XML parent");
    active.add(value);
    stack.push({ node, value, keys: Object.keys(value), index: 0, repeat: 0 });
  }
  enter(root, input);
  while (stack.length) {
    const frame = stack.at(-1);
    const { node, value, keys, index } = frame;
    if (index === keys.length) {
      stack.pop();
      active.delete(value);
      continue;
    }
    const key = keys[index],
      item = value[key];
    if (key === attr) {
      if (item != null) node.att(item);
    } else if (key === text) scalar(node, item);
    else if (Array.isArray(item)) {
      if (frame.repeat < item.length) {
        enter(node.ele(key), item[frame.repeat++]);
        continue;
      }
      frame.repeat = 0;
    } else enter(node.ele(key), item);
    frame.index++;
  }
}
class Builder {
  constructor(options = {}) {
    this.options = { ...options };
  }
  buildObject(input) {
    const o = this.options;
    let name = o.rootName ?? "root";
    if (name === "root" && input && typeof input === "object") {
      const keys = Object.keys(input);
      if (keys.length === 1) {
        name = keys[0];
        input = input[name];
      }
    }
    const doc = create(
      name,
      o.xmldec ?? { version: "1.0", encoding: "UTF-8", standalone: true },
      o.doctype,
      { headless: !!o.headless },
    );
    writeValue(doc, input, o);
    return doc.end(o.renderOpts ?? { pretty: true });
  }
}
module.exports = { Parser, Builder, parseString, parseStringPromise };
