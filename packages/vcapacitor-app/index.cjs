"use strict";
const { registerPlugin, WebPlugin } = require("vcapacitor-core");

const lifecycle = new Set(["appStateChange", "pause", "resume"]);

class BrowserApp extends WebPlugin {
  #document;
  #change = (event) => {
    if (event.currentTarget !== this.#document) return;
    const isActive = !this.#document.hidden;
    this.notifyListeners("appStateChange", { isActive });
    this.notifyListeners(isActive ? "resume" : "pause", null);
  };
  #detach() {
    this.#document?.removeEventListener("visibilitychange", this.#change);
    this.#document = undefined;
  }

  async addListener(event, listener) {
    if (!lifecycle.has(event)) return super.addListener(event, listener);
    const next = globalThis.document;
    if (next !== this.#document) {
      this.#detach();
      next?.addEventListener("visibilitychange", this.#change);
      this.#document = next;
    }
    const handle = await super.addListener(event, listener);
    return {
      remove: async () => {
        await handle.remove();
        for (const name of lifecycle) if (this.hasListeners(name)) return;
        this.#detach();
      },
    };
  }

  removeAllListeners() {
    this.#detach();
    return super.removeAllListeners();
  }

  getState() {
    return { isActive: !globalThis.document?.hidden };
  }
  getAppLanguage() {
    const locale = globalThis.navigator?.language ?? "";
    return { value: locale.split("-", 1)[0].toLowerCase() };
  }
  // A browser's location is not a native launch intent.
  getLaunchUrl() {
    return { url: "" };
  }
  exitApp() {
    throw this.unimplemented("Not implemented on web.");
  }
  minimizeApp() {
    throw this.unimplemented("Not implemented on web.");
  }
  getInfo() {
    throw this.unimplemented("Not implemented on web.");
  }
  toggleBackButtonHandler() {
    throw this.unimplemented("Not implemented on web.");
  }
  toggleEdgeGestureHandler() {
    throw this.unimplemented("Not implemented on web.");
  }
}

// Forward native URLs verbatim. Routing policy and duplicate suppression
// belong to the caller, which knows whether a URL should be accepted.
const App = registerPlugin("App", { web: new BrowserApp() });
module.exports = { App };
