"use strict";
function adapter(fn, wrap) {
  return Object.defineProperty(wrap, "name", {
    value: fn.name,
    configurable: true,
  });
}
function fromCallback(fn) {
  return adapter(fn, function (...args) {
    if (typeof args.at(-1) === "function") {
      Reflect.apply(fn, this, args);
      return;
    }
    return new Promise((resolve, reject) => {
      args.push((error, value) => (error ? reject(error) : resolve(value)));
      Reflect.apply(fn, this, args);
    });
  });
}
function fromPromise(fn) {
  return adapter(fn, function (...args) {
    if (typeof args.at(-1) !== "function") return Reflect.apply(fn, this, args);
    const done = args.pop();
    Reflect.apply(fn, this, args).then((value) => done(null, value), done);
  });
}
module.exports = { fromCallback, fromPromise };
