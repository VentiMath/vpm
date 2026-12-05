"use strict";
const http = require("node:http");
const path = require("node:path");
const Router = require("vrouter");
const finalhandler = require("vfinalhandler");
const once = require("vonce");
const handlers = require("./handlers");
const utils = require("./utils");
const View = require("./view");
const trustDefault = "@@symbol:trust_proxy_default";
const debug = require("vdebug")("express:application");
const app = (module.exports = {});

app.init = function () {
  for (const key of ["cache", "engines", "settings"])
    this[key] = Object.create(null);
  this.defaultConfiguration();
  let router;
  Object.defineProperty(this, "router", {
    enumerable: true,
    configurable: true,
    get: () =>
      (router ||= Router({
        caseSensitive: this.enabled("case sensitive routing"),
        strict: this.enabled("strict routing"),
      })),
  });
};
app.defaultConfiguration = function () {
  debug("initializing application");
  this.enable("x-powered-by");
  for (const [key, value] of Object.entries({
    etag: "weak",
    env: process.env.NODE_ENV || "development",
    "query parser": "simple",
    "subdomain offset": 2,
    "trust proxy": false,
    view: View,
    views: path.resolve("views"),
    "jsonp callback name": "callback",
  }))
    this.set(key, value);
  Object.defineProperty(this.settings, trustDefault, {
    value: true,
    configurable: true,
  });
  this.locals = Object.create(null);
  this.locals.settings = this.settings;
  this.mountpath = "/";
  if (this.get("env") === "production") this.enable("view cache");
  this.on("mount", function (parent) {
    if (
      this.settings[trustDefault] &&
      typeof parent.settings["trust proxy fn"] === "function"
    ) {
      delete this.settings["trust proxy"];
      delete this.settings["trust proxy fn"];
    }
    for (const key of ["request", "response", "engines", "settings"])
      Object.setPrototypeOf(this[key], parent[key]);
  });
};
app.handle = function (req, res, callback) {
  const done =
    callback ||
    finalhandler(req, res, {
      env: this.get("env"),
      onerror: (error) => {
        if (this.get("env") !== "test") console.error(error);
      },
    });
  if (this.enabled("x-powered-by")) res.setHeader("X-Powered-By", "Express");
  req.res = res;
  res.req = req;
  Object.setPrototypeOf(req, this.request);
  Object.setPrototypeOf(res, this.response);
  res.locals ||= Object.create(null);
  this.router.handle(req, res, done);
};
app.use = function (...args) {
  let probe = args[0],
    offset = 0,
    mount = "/";
  const seen = new Set();
  while (Array.isArray(probe) && probe.length) {
    if (seen.has(probe)) throw new TypeError("cyclic handler array");
    seen.add(probe);
    probe = probe[0];
  }
  if (typeof probe !== "function") {
    mount = args[0];
    offset = 1;
  }
  const callbacks = handlers(args, offset),
    children = [];
  const middleware = callbacks.map((fn) => {
    if (!fn.handle || !fn.set) return fn;
    children.push(fn);
    return function mounted_app(req, res, next) {
      const parent = req.app;
      fn.handle(req, res, (error) => {
        Object.setPrototypeOf(req, parent.request);
        Object.setPrototypeOf(res, parent.response);
        next(error);
      });
    };
  });
  // Registration validates every callback and matcher before mounting children.
  this.router.use(mount, middleware);
  for (const child of children) {
    child.mountpath = mount;
    child.parent = this;
    child.emit("mount", this);
  }
  return this;
};
app.route = function (path) {
  return this.router.route(path);
};
const nativeRoute = app.route;
app.engine = function (extension, engine) {
  if (typeof engine !== "function")
    throw new Error("callback function required");
  this.engines[extension.startsWith(".") ? extension : "." + extension] =
    engine;
  return this;
};
app.param = function (names, fn) {
  for (const name of Array.isArray(names) ? names : [names])
    this.router.param(name, fn);
  return this;
};
app.set = function (key, value) {
  if (arguments.length === 1) return this.settings[key];
  const compiler =
    key === "etag"
      ? utils.compileETag
      : key === "query parser"
        ? utils.compileQueryParser
        : key === "trust proxy"
          ? utils.compileTrust
          : null;
  const compiled = compiler ? compiler(value) : undefined;
  this.settings[key] = value;
  if (compiler) this.set(key + " fn", compiled);
  if (key === "trust proxy")
    Object.defineProperty(this.settings, trustDefault, {
      value: false,
      configurable: true,
    });
  return this;
};
app.path = function () {
  return this.parent ? this.parent.path() + this.mountpath : "";
};
app.enabled = function (key) {
  return !!this.set(key);
};
app.disabled = function (key) {
  return !this.set(key);
};
app.enable = function (key) {
  return this.set(key, true);
};
app.disable = function (key) {
  return this.set(key, false);
};
for (const method of utils.methods)
  app[method] = function (path, ...args) {
    if (method === "get" && arguments.length === 1) return this.set(path);
    if (this.route === nativeRoute) this.router[method](path, ...args);
    else {
      const list = handlers(args);
      this.route(path)[method](...list);
    }
    return this;
  };
app.all = function (path, ...args) {
  const list = handlers(args),
    route = this.route(path);
  for (const method of utils.methods) route[method](...list);
  return this;
};
app.render = function (name, options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  const opts = { ...this.locals, ...options?._locals, ...options };
  opts.cache ??= this.enabled("view cache");
  let view = opts.cache && this.cache[name];
  if (!view) {
    const Constructor = this.get("view");
    view = new Constructor(name, {
      defaultEngine: this.get("view engine"),
      root: this.get("views"),
      engines: this.engines,
    });
    if (!view.path) {
      const roots = Array.isArray(view.root) ? view.root : [view.root];
      const location =
        roots.length > 1
          ? 'directories "' +
            roots.slice(0, -1).join('", "') +
            '" or "' +
            roots.at(-1) +
            '"'
          : 'directory "' + view.root + '"';
      const error = new Error(
        'Failed to lookup view "' + name + '" in views ' + location,
      );
      error.view = view;
      return callback(error);
    }
    if (opts.cache) this.cache[name] = view;
  }
  try {
    view.render(opts, callback);
  } catch (error) {
    callback(error);
  }
};
app.listen = function (...args) {
  const server = http.createServer(this);
  if (typeof args.at(-1) === "function")
    server.once("error", (args[args.length - 1] = once(args.at(-1))));
  return server.listen(...args);
};
