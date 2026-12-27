"use strict";
const { getCleanUrl } = require("vmswjs-interceptors");
const { message } = require("vstatuses");
const encoder = new TextEncoder();
class HttpResponse extends Response {
  constructor(body = null, init = {}) {
    const status = init.status ?? 200;
    super(body, {
      ...init,
      status,
      statusText: init.statusText ?? message[status] ?? "",
    });
  }
  static json(value, init = {}) {
    const text = JSON.stringify(value);
    const headers = new Headers(init.headers);
    if (!headers.has("content-type"))
      headers.set("content-type", "application/json");
    if (!headers.has("content-length"))
      headers.set(
        "content-length",
        String(text === undefined ? 0 : encoder.encode(text).length),
      );
    return new HttpResponse(text, { ...init, headers });
  }
}

function segments(path) {
  const parts = path.slice(1).split("/");
  if (parts.at(-1) === "") parts.pop();
  return parts;
}
function compile(path) {
  if (
    typeof path !== "string" ||
    !/^(?:\/(?!\/)|https?:\/\/)/i.test(path) ||
    /[?#*()]/.test(path)
  )
    throw new TypeError("Expected an HTTP path with optional named segments");
  const absolute = path.startsWith("/") ? null : new URL(path);
  const parts = segments(absolute ? absolute.pathname : path);
  const names = new Set();
  const pattern = parts.map((part) => {
    if (!part.startsWith(":")) return part.toLowerCase();
    const name = part.slice(1);
    if (!/^[a-zA-Z_]\w*$/.test(name) || names.has(name))
      throw new TypeError("Invalid route parameter " + name);
    names.add(name);
    return { name };
  });
  return { origin: absolute?.origin, pattern };
}
function input(url, baseUrl) {
  return {
    origin: url.origin,
    base: baseUrl ? new URL(baseUrl).origin : globalThis.location?.origin,
    parts: segments(getCleanUrl(url, false)),
  };
}
function match(route, actual) {
  const { pattern, origin } = route;
  if (
    (origin ?? actual.base) !== actual.origin ||
    pattern.length !== actual.parts.length
  )
    return;
  const params = Object.create(null);
  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i],
      v = actual.parts[i];
    if (typeof p === "string") {
      if (p !== v.toLowerCase()) return;
    } else {
      if (!v) return;
      params[p.name] = decodeURIComponent(v);
    }
  }
  return params;
}
function matchRequestUrl(url, path, baseUrl) {
  const params = match(compile(path), input(url, baseUrl));
  return params ? { matches: true, params } : { matches: false, params: {} };
}
class HttpHandler {
  constructor(method, path, resolver) {
    this.info = { method, path, header: method + " " + path };
    this.route = compile(path);
    this.resolver = resolver;
  }
  async run({ request, requestId, resolutionContext }) {
    if (request.method !== this.info.method) return null;
    const params = match(
      this.route,
      input(new URL(request.url), resolutionContext?.baseUrl),
    );
    if (!params) return null;
    const response = await this.resolver({ request, params, requestId });
    return {
      handler: this,
      request,
      requestId,
      response,
      parsedResult: { match: { matches: true, params } },
    };
  }
}
const method = (name) => (path, resolver) =>
  new HttpHandler(name, path, resolver);
const http = Object.freeze({
  get: method("GET"),
  post: method("POST"),
  put: method("PUT"),
  delete: method("DELETE"),
});

// Make one pass at setup. For each request, split the pathname only once
// and scan only the handlers for its method and segment count, in order.
function router(handlers) {
  const methods = new Map();
  for (const h of handlers) {
    if (!(h instanceof HttpHandler))
      throw new TypeError("Expected HTTP handlers");
    const m = h.info.method;
    if (!methods.has(m)) methods.set(m, new Map());
    const buckets = methods.get(m),
      size = h.route.pattern.length;
    if (!buckets.has(size)) buckets.set(size, []);
    buckets.get(size).push(h);
  }
  return async (request, requestId, baseUrl) => {
    const routes = methods.get(request.method);
    if (!routes) return;
    const actual = input(new URL(request.url), baseUrl);
    const bucket = routes.get(actual.parts.length);
    if (!bucket) return;
    for (const h of bucket) {
      const params = match(h.route, actual);
      if (!params) continue;
      const response = await h.resolver({ request, requestId, params });
      if (response != null) {
        if (!(response instanceof Response))
          throw new TypeError("Expected a Response from the mock handler");
        return response;
      }
    }
  };
}
module.exports = { HttpResponse, http, matchRequestUrl, router };
