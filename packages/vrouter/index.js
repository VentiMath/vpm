"use strict";
const Layer = require("./lib/layer"),
  Route = require("./lib/route"),
  handlers = require("./lib/handlers"),
  invoke = require("./lib/invoke");
const { parse } = require("node:url"),
  methods = require("node:http").METHODS.map((x) => x.toLowerCase());
const debug = require("vdebug")("router");
function Router(options) {
  const settings = options || {};
  function router(req, res, next) {
    return router.handle(req, res, next);
  }
  Object.setPrototypeOf(router, new.target ? this : Router.prototype);
  Object.assign(router, {
    caseSensitive: settings.caseSensitive,
    mergeParams: settings.mergeParams,
    strict: settings.strict,
    params: Object.create(null),
    stack: [],
  });
  return router;
}
Router.prototype = Object.create(Function.prototype, {
  constructor: { value: Router, writable: true, configurable: true },
});
Router.Route = Route;
Router.prototype.param = function (name, fn) {
  if (!name) throw new TypeError("argument name is required");
  if (typeof name !== "string")
    throw new TypeError("argument name must be a string");
  if (!fn) throw new TypeError("argument fn is required");
  if (typeof fn !== "function")
    throw new TypeError("argument fn must be a function");
  (this.params[name] || (this.params[name] = [])).push(fn);
  return this;
};
Router.prototype.use = function (...args) {
  let path = "/",
    offset = 0,
    probe = args[0];
  const seen = new Set();
  while (Array.isArray(probe) && probe.length) {
    if (seen.has(probe)) throw new TypeError("cyclic handler array");
    seen.add(probe);
    probe = probe[0];
  }
  if (typeof probe !== "function") {
    path = args[0];
    offset = 1;
  }
  const callbacks = handlers(args, offset),
    first = new Layer(
      path,
      { sensitive: this.caseSensitive, strict: false, end: false },
      callbacks[0],
    );
  const layers = [
    first,
    ...callbacks.slice(1).map((fn) => Layer.withMatcher(first, fn)),
  ];
  for (const layer of layers) this.stack.push(layer);
  return this;
};
function attach(router, path, route) {
  const layer = new Layer(
    path,
    { sensitive: router.caseSensitive, strict: router.strict, end: true },
    (req, res, next) => route.dispatch(req, res, next),
  );
  layer.route = route;
  router.stack.push(layer);
  return route;
}
Router.prototype.route = function (path) {
  return attach(this, path, new Route(path));
};
for (const method of [...methods, "all"])
  Router.prototype[method] = function (path, ...args) {
    const list = handlers(args),
      route = new Route(path);
    Route.addHandlers(route, method, list);
    attach(this, path, route);
    return this;
  };
const unusual = /[\t\n\f\r #\u00a0\ufeff]/;
function pathname(url) {
  if (typeof url !== "string") return;
  try {
    if (url[0] === "/" && !unusual.test(url)) {
      const q = url.indexOf("?");
      return q < 0 ? url : url.slice(0, q);
    }
    return parse(url).pathname;
  } catch {}
}
function hostPrefix(url) {
  if (typeof url !== "string" || url[0] === "/") return "";
  const search = url.indexOf("?"),
    scheme = url.slice(0, search < 0 ? url.length : search).indexOf("://");
  if (scheme < 0) return "";
  const slash = url.indexOf("/", scheme + 3);
  return slash < 0 ? "" : url.slice(0, slash);
}
function combine(child, parent) {
  if (!parent || typeof parent !== "object") return child;
  const output = Object.assign(Object.create(null), parent, child);
  let n = 0,
    offset = 0;
  if (Object.hasOwn(child, 0) && Object.hasOwn(parent, 0)) {
    while (Object.hasOwn(child, n)) n++;
    while (Object.hasOwn(parent, offset)) offset++;
    // Rebuild numeric captures as a shifted sequence without changing the layer.
    for (let i = 0; i < n; i++) delete output[i];
    Object.assign(output, parent);
    for (const key of Object.keys(child)) {
      const number = Number(key);
      if (
        Number.isInteger(number) &&
        number >= 0 &&
        String(number) === key &&
        (number < n || (number >= offset && number < offset + n))
      )
        continue;
      output[key] = child[key];
    }
    for (let i = 0; i < n; i++) output[i + offset] = child[i];
  }
  return output;
}
function parameters(registry, keys, memo, req, res, done, layer, pattern) {
  let cursor = 0,
    depth = 0;
  function nextName(error) {
    if (error) return done(error);
    if (depth >= 64) return setImmediate(nextName);
    while (cursor < keys.length) {
      const name = keys[cursor++],
        input = req.params[name],
        list = Object.hasOwn(registry, name) ? registry[name] : null;
      if (input === undefined || !list) continue;
      const cached = memo[name];
      if (
        cached &&
        (cached.input === input || (cached.error && cached.error !== "route"))
      ) {
        req.params[name] = cached.value;
        if (cached.error) return done(cached.error);
        continue;
      }
      const state = (memo[name] = { input, value: input, error: null });
      let at = 0;
      const advance = (error) => {
        if (depth >= 64) return setImmediate(advance, error);
        state.value = req.params[name];
        if (error) {
          state.error = error;
          return done(error);
        }
        if (at === list.length) {
          depth++;
          try {
            return nextName();
          } finally {
            depth--;
          }
        }
        depth++;
        try {
          (() => {
            const fn = list[at++];
            invoke(
              fn,
              [req, res, advance, input, name],
              advance,
              "parameters",
              { req, res, layer, route: pattern, handler: fn, param: name },
            );
          })();
        } finally {
          depth--;
        }
      };
      return advance();
    }
    done();
  }
  nextName();
}
Router.prototype.handle = function (req, res, callback) {
  if (debug.enabled) debug("dispatching %s %s", req.method, req.url);
  if (!callback) throw new TypeError("argument callback is required");
  if (typeof callback !== "function")
    throw new TypeError("argument callback must be a function");
  const original = { params: req.params, next: req.next, baseUrl: req.baseUrl },
    base = req.baseUrl || "",
    host = hostPrefix(req.url),
    stack = this.stack,
    registry = this.params,
    merge = this.mergeParams;
  const memo = Object.create(null),
    allowed = new Set();
  let cursor = 0,
    depth = 0,
    undo = null,
    lastUrl,
    lastPath;
  req.originalUrl = req.originalUrl || req.url;
  req.baseUrl = base;
  req.next = next;
  function finish(error) {
    Object.assign(req, original);
    if (!error && req.method === "OPTIONS" && allowed.size) {
      try {
        const value = [...allowed].sort().join(", ");
        res.setHeader("Allow", value);
        res.setHeader("Content-Length", Buffer.byteLength(value));
        res.setHeader("Content-Type", "text/plain");
        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.end(value);
      } catch (e) {
        error = e;
      }
    }
    callback(error);
  }
  function next(error) {
    invoke.mark(req, error);
    if (undo) {
      const restore = undo;
      undo = null;
      restore();
    }
    if (error === "route") error = null;
    if (error === "router") return setImmediate(finish, null);
    if (depth >= 64) return setImmediate(next, error);
    if (cursor >= stack.length) return setImmediate(finish, error);
    if (req.url !== lastUrl) {
      lastUrl = req.url;
      lastPath = pathname(lastUrl);
    }
    const path = lastPath;
    if (path == null) return finish(error);
    while (cursor < stack.length) {
      const layer = stack[cursor++];
      let matched;
      try {
        matched = layer.match(path);
      } catch (e) {
        error = error || e;
        invoke.mark(req, error);
        continue;
      }
      if (!matched) continue;
      const route = layer.route;
      if (route) {
        if (error) continue;
        const handles = route._handlesMethod(req.method);
        if (!handles && req.method === "OPTIONS")
          for (const m of route._methods()) allowed.add(m);
        if (!handles && req.method !== "HEAD") continue;
        req.route = route;
      }
      const matchedPath = matched.path,
        keys = matched.keys;
      req.params = merge
        ? combine(matched.params, original.params)
        : matched.params;
      const dispatch = (paramError) => {
        if (paramError) return next(error || paramError);
        if (!route && matchedPath) {
          if (
            !path.startsWith(matchedPath) ||
            (path[matchedPath.length] && path[matchedPath.length] !== "/")
          )
            return next(error);
          req.url = host + req.url.slice(host.length + matchedPath.length);
          const slash = !host && req.url[0] !== "/";
          if (slash) req.url = "/" + req.url;
          req.baseUrl = base + matchedPath.replace(/\/$/, "");
          undo = () => {
            let suffix = req.url;
            if (
              slash &&
              suffix[0] === "/" &&
              (suffix.length === 1 || suffix[1] === "?")
            )
              suffix = suffix.slice(1);
            let prefix = matchedPath;
            if (prefix.endsWith("/") && suffix.startsWith("/"))
              prefix = prefix.slice(0, -1);
            req.url = host + prefix + suffix.slice(host.length);
            req.baseUrl = base;
          };
        }
        depth++;
        try {
          return error
            ? layer.handleError(error, req, res, next, matched.pattern)
            : route
              ? route.dispatch(req, res, next, matched.pattern)
              : layer.handleRequest(req, res, next, matched.pattern);
        } finally {
          depth--;
        }
      };
      return keys.length
        ? parameters(
            registry,
            keys,
            memo,
            req,
            res,
            dispatch,
            layer,
            matched.pattern,
          )
        : dispatch();
    }
    finish(error);
  }
  next();
};
Router.prototype.listRoutes = function () {
  const result = [];
  for (const layer of this.stack) {
    const route = layer.route,
      nested =
        !route && Array.isArray(layer.handle.stack) ? layer.handle : undefined;
    if (!route && !nested) continue;
    const methods = route
      ? route._methods().map((m) => (m === "_ALL" ? "*" : m))
      : undefined;
    for (const path of layer.patterns)
      result.push({
        path,
        methods: methods && methods.slice(),
        router: nested,
      });
  }
  return result;
};
module.exports = Router;

module.exports.Route = Route;
