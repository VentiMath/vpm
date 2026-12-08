"use strict";
const { IncomingMessage } = require("node:http");
const { isIP } = require("node:net");
const accepts = require("vaccepts"),
  parse = require("vparseurl"),
  proxy = require("vproxy-addr");
const typeis = require("vtype-is/legacy"),
  range = require("vrange-parser/legacy"),
  fresh = require("vfresh/legacy");
const request = (module.exports = Object.create(IncomingMessage.prototype));
request.header = request.get = function (name) {
  if (!name) throw new TypeError("name argument is required to req.get");
  if (typeof name !== "string")
    throw new TypeError("name must be a string to req.get");
  const key = name.toLowerCase(),
    own = (key) =>
      Object.hasOwn(this.headers, key) ? this.headers[key] : undefined;
  return key === "referer" || key === "referrer"
    ? own("referrer") || own("referer")
    : own(key);
};
for (const [name, method] of Object.entries({
  accepts: "types",
  acceptsEncodings: "encodings",
  acceptsCharsets: "charsets",
  acceptsLanguages: "languages",
})) {
  request[name] = function (...values) {
    return accepts(this)[method](...values);
  };
}
request.range = function (size, options) {
  const value = this.get("Range");
  return value ? range(size, value, options) : undefined;
};
request.is = function (...values) {
  return typeis(this, Array.isArray(values[0]) ? values[0] : values);
};
const getters = {
  query() {
    const parser = this.app.get("query parser fn");
    return parser ? parser(parse(this).query) : Object.create(null);
  },
  path() {
    return parse(this).pathname;
  },
  protocol() {
    const fallback = this.socket.encrypted ? "https" : "http";
    return this.app.get("trust proxy fn")(this.socket.remoteAddress, 0)
      ? (this.get("X-Forwarded-Proto") || fallback).split(",")[0].trim()
      : fallback;
  },
  secure() {
    return this.protocol === "https";
  },
  ip() {
    return proxy(this, this.app.get("trust proxy fn"));
  },
  ips() {
    return proxy.all(this, this.app.get("trust proxy fn")).slice(1).reverse();
  },
  host() {
    const forwarded = this.get("X-Forwarded-Host");
    if (
      forwarded &&
      this.app.get("trust proxy fn")(this.socket.remoteAddress, 0)
    )
      return forwarded.split(",")[0].trimEnd() || undefined;
    return this.get("Host") || undefined;
  },
  hostname() {
    const host = this.host;
    if (!host) return;
    const colon = host.indexOf(
      ":",
      host[0] === "[" ? host.indexOf("]") + 1 : 0,
    );
    return colon < 0 ? host : host.slice(0, colon);
  },
  subdomains() {
    const name = this.hostname;
    return name
      ? (isIP(name) ? [name] : name.split(".").reverse()).slice(
          this.app.get("subdomain offset"),
        )
      : [];
  },
  fresh() {
    const status = this.res.statusCode;
    return (
      ["GET", "HEAD", "QUERY"].includes(this.method) &&
      (status === 304 || (status >= 200 && status < 300)) &&
      fresh(this.headers, {
        etag: this.res.get("ETag"),
        "last-modified": this.res.get("Last-Modified"),
      })
    );
  },
  stale() {
    return !this.fresh;
  },
  xhr() {
    return (
      (this.get("X-Requested-With") || "").toLowerCase() === "xmlhttprequest"
    );
  },
};
for (const [name, get] of Object.entries(getters))
  Object.defineProperty(request, name, {
    get,
    enumerable: true,
    configurable: true,
  });
