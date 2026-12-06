"use strict";
const invoke = require("./invoke"),
  Layer = require("./layer"),
  handlers = require("./handlers"),
  methods = require("node:http").METHODS.map((s) => s.toLowerCase());
const debug = require("vdebug")("router:route");
function Route(path) {
  if (debug.enabled) debug("new %o", path);
  this.path = path;
  this.stack = [];
  this.methods = Object.create(null);
}
Route.prototype._handlesMethod = function (method) {
  const name = typeof method === "string" ? method.toLowerCase() : method;
  return !!(
    this.methods._all ||
    this.methods[name === "head" && !this.methods.head ? "get" : name]
  );
};
Route.prototype._methods = function () {
  const names = Object.keys(this.methods);
  if (this.methods.get && !this.methods.head) names.push("head");
  return names.map((s) => s.toUpperCase());
};
Route.prototype.dispatch = function (req, res, done, pattern = this.path) {
  if (!this.stack.length) return done();
  let method =
    typeof req.method === "string" ? req.method.toLowerCase() : req.method;
  if (method === "head" && !this.methods.head) method = "get";
  req.route = this;
  const stack = this.stack;
  let cursor = 0,
    depth = 0;
  function next(error) {
    invoke.mark(req, error);
    if (error === "route") return done();
    if (error === "router") return done(error);
    if (depth >= 64) return setImmediate(next, error);
    while (cursor < stack.length) {
      const layer = stack[cursor++];
      if (layer.method && layer.method !== method) continue;
      depth++;
      try {
        return error
          ? layer.handleError(error, req, res, next, pattern)
          : layer.handleRequest(req, res, next, pattern);
      } finally {
        depth--;
      }
    }
    return done(error);
  }
  next();
};
Route.addHandlers = function (route, method, callbacks) {
  if (debug.enabled) debug("%s %s", method, route.path);
  const built = callbacks.map((fn) => {
    const layer = Layer.forHandler(fn);
    layer.method = method === "all" ? undefined : method;
    return layer;
  });
  route.methods[method === "all" ? "_all" : method] = true;
  for (const layer of built) route.stack.push(layer);
  return route;
};
for (const method of [...methods, "all"])
  Route.prototype[method] = function (...args) {
    return Route.addHandlers(this, method, handlers(args));
  };
module.exports = Route;
