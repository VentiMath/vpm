"use strict";
const { URL, URLSearchParams } = require("./index.cjs");
// jsdom installs each interface separately. Give each window independent
// prototypes, including the live parameters returned from URL.searchParams.
const realms = new WeakMap();
function realm(win) {
  let classes = realms.get(win);
  if (!classes) {
    class WindowParams extends URLSearchParams {}
    class WindowURL extends URL {
      get searchParams() {
        const params = super.searchParams;
        if (!(params instanceof WindowParams))
          Object.setPrototypeOf(params, WindowParams.prototype);
        return params;
      }
      static parse(value, base) {
        return URL.canParse(value, base) ? new WindowURL(value, base) : null;
      }
    }
    classes = { URL: WindowURL, URLSearchParams: WindowParams };
    for (const name of Object.keys(classes))
      Object.defineProperty(classes[name], "name", { value: name });
    realms.set(win, classes);
  }
  return classes;
}
function installer(name) {
  return {
    install(win) {
      Object.defineProperty(win, name, {
        value: realm(win)[name],
        writable: true,
        configurable: true,
      });
    },
  };
}
module.exports = {
  URL: installer("URL"),
  URLSearchParams: installer("URLSearchParams"),
};
