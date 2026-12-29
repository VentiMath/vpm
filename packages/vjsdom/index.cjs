"use strict";
const { EventEmitter } = require("node:events");
const createWindow = require("./window.cjs");
class VirtualConsole extends EventEmitter {
  // A page's console.error is a log, not an unhandled EventEmitter failure.
  constructor() {
    super();
    this.on("error", () => {});
  }
  forwardTo(output, options = {}) {
    for (const name of [
      "log",
      "error",
      "warn",
      "info",
      "debug",
      "trace",
      "dir",
    ])
      this.on(name, (...args) => output[name]?.(...args));
    if (options.jsdomErrors !== "none")
      this.on("jsdomError", (err) => output.error(err));
    return this;
  }
}
class JSDOM {
  constructor(html = "", options = {}) {
    if (options.runScripts != null && options.runScripts !== "outside-only")
      throw new TypeError("Only outside-only script evaluation is supported");
    if (
      options.resources != null ||
      options.includeNodeLocations ||
      (options.contentType && !/^text\/html(?:;|$)/i.test(options.contentType))
    )
      throw new TypeError("Unsupported document options");
    this.virtualConsole =
      options.virtualConsole ?? new VirtualConsole().forwardTo(console);
    this.window = createWindow(html, options, this.virtualConsole);
  }
  serialize() {
    return this.window.document._serialize();
  }
  getInternalVMContext() {
    return this.window._context();
  }
  reconfigure(options) {
    if (options.url) this.window.location.href = options.url;
  }
  static fragment(html) {
    const d = new JSDOM().window.document;
    const el = d.createElement("template");
    el.innerHTML = html;
    return el.content;
  }
}
module.exports = { JSDOM, VirtualConsole };
