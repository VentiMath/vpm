"use strict";
const { EventEmitter } = require("node:events");
const { isProxy } = require("node:util").types;
const merge = require("vmerge-descriptors");
const application = require("./application"),
  request = require("./request"),
  response = require("./response");
const Router = require("vrouter"),
  body = require("vbody-parser");
function install(target, source) {
  if (
    isProxy(source) ||
    Object.getPrototypeOf(Function.prototype) !== Object.prototype
  )
    return merge(target, source, false);
  for (const key of Reflect.ownKeys(source)) {
    if (Object.hasOwn(target, key)) continue;
    const descriptor = Object.getOwnPropertyDescriptor(source, key);
    if (!descriptor) continue;
    if (
      !(key in target) &&
      descriptor.writable &&
      descriptor.enumerable &&
      descriptor.configurable
    )
      target[key] = descriptor.value;
    else Object.defineProperty(target, key, descriptor);
  }
}
function express() {
  function app(req, res, next) {
    app.handle(req, res, next);
  }
  install(app, EventEmitter.prototype);
  install(app, application);
  for (const [name, prototype] of [
    ["request", request],
    ["response", response],
  ]) {
    app[name] = Object.create(prototype, {
      app: { value: app, writable: true, enumerable: true, configurable: true },
    });
  }
  app.init();
  return app;
}
Object.assign(express, {
  application,
  request,
  response,
  Router,
  Route: Router.Route,
  static: require("vserve-static"),
});
for (const key of ["json", "raw", "text", "urlencoded"])
  express[key] = body[key];
module.exports = express;

// Static CommonJS export assignments also expose the established ESM names.
module.exports.application = application;
module.exports.request = request;
module.exports.response = response;
module.exports.Router = Router;
module.exports.Route = Router.Route;
module.exports.static = require("vserve-static");
module.exports.json = body.json;
module.exports.raw = body.raw;
module.exports.text = body.text;
module.exports.urlencoded = body.urlencoded;
