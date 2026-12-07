"use strict";
const content = require("vcontent-type"),
  etag = require("vetag/legacy"),
  mime = require("vmime-types");
const proxy = require("vproxy-addr"),
  qs = require("vqs"),
  query = require("node:querystring");
exports.methods = require("node:http").METHODS.map((name) =>
  name.toLowerCase(),
);
for (const [name, weak] of [
  ["etag", false],
  ["wetag", true],
])
  exports[name] = (body, encoding) =>
    etag(
      (typeof body === "string" && (!encoding || encoding === "utf8")) ||
        Buffer.isBuffer(body)
        ? body
        : Buffer.from(body, encoding),
      { weak },
    );
exports.normalizeType = (type) => {
  if (!type.includes("/"))
    return {
      value: mime.lookup(type) || "application/octet-stream",
      params: {},
    };
  const fields = type.split(";"),
    result = { value: fields.shift().trim(), quality: 1, params: {} };
  for (const field of fields) {
    const at = field.indexOf("=");
    if (at < 0) continue;
    const name = field.slice(0, at).trim(),
      value = field.slice(at + 1).trim();
    if (name === "q") result.quality = parseFloat(value);
    else
      Object.defineProperty(result.params, name, {
        value,
        writable: true,
        enumerable: true,
        configurable: true,
      });
  }
  return result;
};
exports.normalizeTypes = (types) => types.map(exports.normalizeType);
exports.compileETag = (value) => {
  if (typeof value === "function" || value === false) return value || undefined;
  if (value === true || value === "weak") return exports.wetag;
  if (value === "strong") return exports.etag;
  throw new TypeError("unknown value for etag function: " + value);
};
exports.compileQueryParser = (value) => {
  if (typeof value === "function" || value === false) return value || undefined;
  if (value === true || value === "simple") return query.parse;
  if (value === "extended")
    return (text) => qs.parse(text, { allowPrototypes: true });
  throw new TypeError("unknown value for query parser function: " + value);
};
exports.compileTrust = (value) => {
  if (typeof value === "function") return value;
  if (value === true) return () => true;
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0)
      throw new TypeError(
        "trust proxy hop count must be a non-negative safe integer",
      );
    return (address, index) => index < value;
  }
  return proxy.compile(
    typeof value === "string"
      ? value.split(",").map((s) => s.trim())
      : value || [],
  );
};
exports.isUtf8ContentType = (value) =>
  value === "application/json; charset=utf-8" ||
  value === "text/html; charset=utf-8" ||
  value === "text/plain; charset=utf-8";
exports.setCharset = (type, charset) => {
  if (
    !type ||
    !charset ||
    (charset === "utf-8" && exports.isUtf8ContentType(type))
  )
    return type;
  const parsed = content.parse(type);
  parsed.parameters.charset = charset;
  return content.format(parsed);
};
