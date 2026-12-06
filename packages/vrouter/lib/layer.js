"use strict";
const { match } = require("vpath-to-regexp"),
  captures = require("./regexp"),
  invoke = require("./invoke");
const debug = require("vdebug")("router:layer");
function decode(value) {
  if (typeof value !== "string" || !value.includes("%")) return value;
  try {
    return decodeURIComponent(value);
  } catch (error) {
    if (error instanceof URIError) {
      error.message = "Failed to decode param '" + value + "'";
      error.status = error.statusCode = 400;
    }
    throw error;
  }
}
function compile(pattern, options) {
  if (Array.isArray(pattern)) {
    const choices = pattern.map((p) => compile(p, options));
    return (path) => {
      for (const fn of choices) {
        const result = fn(path);
        if (result) return result;
      }
      return false;
    };
  }
  if (pattern instanceof RegExp) {
    const regex = new RegExp(pattern.source, pattern.flags),
      names = captures(regex);
    return (path) => {
      regex.lastIndex = 0;
      const result = regex.exec(path);
      if (!result) return false;
      const params = {};
      for (let i = 1; i < result.length; i++) {
        const value = decode(result[i]);
        if (value !== undefined)
          Object.defineProperty(params, names[i - 1], {
            value,
            writable: true,
            enumerable: true,
            configurable: true,
          });
      }
      return { path: result[0], params, keys: Object.keys(params), pattern };
    };
  }
  const route =
    options.strict || pattern === "/"
      ? pattern
      : String(pattern).replace(/\/+$/, "");
  const matcher = match(route, {
    sensitive: options.sensitive,
    end: options.end,
    trailing: !options.strict,
    decode,
  });
  return (path) => {
    const result = matcher(path);
    return result && { ...result, keys: Object.keys(result.params), pattern };
  };
}
function initialize(layer, fn) {
  layer.handle = fn;
  layer.name = fn.name || "<anonymous>";
}
function Layer(pattern, options = {}, fn) {
  if (!new.target) return new Layer(pattern, options, fn);
  options = options || {};
  if (debug.enabled) debug("new %o", pattern);
  initialize(this, fn);
  this.rawPath = Array.isArray(pattern) ? pattern.flat(Infinity) : pattern;
  this.patterns = (
    Array.isArray(pattern) ? pattern.flat(Infinity) : [pattern]
  ).slice();
  this.slash = pattern === "/" && options.end === false;
  this.matchers = this.slash
    ? []
    : (Array.isArray(pattern) ? pattern : [pattern]).map((p) =>
        compile(p, options),
      );
}
Layer.prototype.match = function (path) {
  if (path == null) return false;
  if (this.slash) return { path: "", params: {}, keys: [], pattern: "/" };
  for (const fn of this.matchers) {
    const found = fn(path);
    if (found) return found;
  }
  return false;
};
Layer.prototype.handleRequest = function (req, res, next, pattern) {
  if (this.handle.length > 3) return next();
  invoke(
    this.handle,
    [req, res, next],
    next,
    "handlers",
    this.route
      ? null
      : { req, res, layer: this, route: pattern, handler: this.handle },
  );
};
Layer.prototype.handleError = function (error, req, res, next, pattern) {
  if (this.handle.length !== 4) return next(error);
  invoke(this.handle, [error, req, res, next], next, "handlers", {
    req,
    res,
    layer: this,
    route: pattern,
    handler: this.handle,
    errorHandler: true,
    incomingError: error,
  });
};
let rootMatcher;
Layer.forHandler = function (fn) {
  if (debug.enabled) debug("new %o", "/");
  const layer = Object.create(Layer.prototype);
  initialize(layer, fn);
  layer.slash = false;
  layer.patterns = ["/"];
  layer.rawPath = "/";
  layer.matchers = [rootMatcher || (rootMatcher = compile("/", {}))];
  return layer;
};
Layer.withMatcher = function (source, fn) {
  if (debug.enabled) debug("new %o", source.rawPath);
  const layer = Object.create(Layer.prototype);
  initialize(layer, fn);
  layer.slash = source.slash;
  layer.patterns = source.patterns.slice();
  layer.rawPath = Array.isArray(source.rawPath)
    ? source.rawPath.slice()
    : source.rawPath;
  layer.matchers = source.matchers.slice();
  return layer;
};
module.exports = Layer;
