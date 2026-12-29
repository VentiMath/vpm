"use strict";
const native = require("node:fs");
const pressure = require("./pressure.cjs");
const installed = new WeakSet();

function protect(target, method, queue) {
  const original = target[method];
  if (typeof original !== "function") return;
  target[method] = function (...args) {
    const done = args[args.length - 1];
    if (typeof done !== "function") return original.apply(target, args);
    let pending;
    function tryAgain() {
      original.apply(target, args);
    }
    args[args.length - 1] = function (error, value) {
      if (error && (error.code === "EMFILE" || error.code === "ENFILE")) {
        pending ??= { retry: tryAgain, finish: done, error };
        queue.defer(pending);
        return;
      }
      if (!error) {
        if (method !== "open") queue.release();
        if (method === "readdir") value.sort();
      }
      return done.apply(this, arguments);
    };
    return original.apply(target, args);
  };
}

function gracefulify(target) {
  if (installed.has(target)) return target;
  const queue = pressure();
  for (const method of [
    "readFile",
    "readdir",
    "open",
    "writeFile",
    "appendFile",
    "copyFile",
  ])
    protect(target, method, queue);
  const { close, closeSync, read, readSync } = target;
  if (close)
    target.close = function (fd, callback) {
      if (typeof callback !== "function") return close.apply(target, arguments);
      return close.call(target, fd, function (error) {
        if (!error) queue.release();
        return callback.apply(this, arguments);
      });
    };
  if (closeSync)
    target.closeSync = function (fd) {
      const result = closeSync.call(target, fd);
      queue.release();
      return result;
    };
  if (read)
    target.read = function (...args) {
      const callback = args[args.length - 1];
      if (typeof callback !== "function") return read.apply(target, args);
      let attempts = 0;
      args[args.length - 1] = function (error) {
        if (error?.code === "EAGAIN" && attempts++ < 10)
          return read.apply(target, args);
        return callback.apply(this, arguments);
      };
      return read.apply(target, args);
    };
  if (readSync)
    target.readSync = function (...args) {
      for (let attempt = 0; ; attempt++) {
        try {
          return readSync.apply(target, args);
        } catch (error) {
          if (error?.code !== "EAGAIN" || attempt >= 10) throw error;
        }
      }
    };
  installed.add(target);
  return target;
}
const api = Object.create(
  Object.getPrototypeOf(native),
  Object.getOwnPropertyDescriptors(native),
);
api.gracefulify = gracefulify;
module.exports = gracefulify(api);
