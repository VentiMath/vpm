"use strict";

const sessions = new WeakMap();
let counter = 0;
function page() {
  const doc = globalThis.document;
  if (!doc?.defaultView)
    throw new Error("Google Maps requires a browser document");
  let session = sessions.get(doc);
  if (!session) {
    session = { doc, window: doc.defaultView, imports: new Map() };
    sessions.set(doc, session);
  }
  return session;
}
function unique(values) {
  return [...new Set(values || [])].sort();
}
function normalize(options) {
  const {
    key,
    apiKey,
    v,
    version,
    language,
    region,
    authReferrerPolicy,
    channel,
    solutionChannel,
    id,
    nonce,
  } = options;
  const query = {
    key: key ?? apiKey,
    v: v ?? version ?? "weekly",
    language,
    region,
    auth_referrer_policy: authReferrerPolicy,
    channel,
    solution_channel: solutionChannel,
    map_ids: unique(options.mapIds).join(","),
  };
  return {
    query,
    signature: JSON.stringify(query),
    id: id || "__googleMapsScriptId",
    nonce,
    libraries: unique(options.libraries),
  };
}
function compatible(a, b) {
  if (a.signature !== b.signature)
    throw new Error("Google Maps is already configured with different options");
}
function setOptions(options) {
  const state = page(),
    next = normalize(options);
  if (state.defaults) compatible(state.defaults, next);
  if (state.request) compatible(state.request, next);
  state.defaults ??= next;
}
function start(state, options, libraries) {
  const { doc, window: host } = state;
  const maps = host.google?.maps;
  if (maps?.importLibrary || maps?.Map) return Promise.resolve(host.google);
  if (!options.query.key) throw new Error("Missing Google Maps API key");
  if (doc.getElementById(options.id))
    throw new Error("Google Maps script id is already in use");
  const script = doc.createElement("script");
  const url = new URL("https://maps.googleapis.com/maps/api/js");
  for (const [name, value] of Object.entries(options.query)) {
    if (value != null && value !== "") url.searchParams.set(name, value);
  }
  let callback;
  do callback = "__vpmMapsReady" + ++counter;
  while (callback in host);
  url.searchParams.set("loading", "async");
  url.searchParams.set("callback", callback);
  if (libraries.length) url.searchParams.set("libraries", libraries.join(","));
  script.id = options.id;
  script.async = true;
  const nonce = options.nonce ?? doc.querySelector("script[nonce]")?.nonce;
  if (nonce) script.nonce = nonce;
  script.src = url.href;
  return new Promise((resolve, reject) => {
    let settled = false;
    function finish(success) {
      if (settled) return;
      settled = true;
      host.clearTimeout(timer);
      script.onerror = null;
      if (host[callback] === ready) delete host[callback];
      if (success) resolve(host.google);
      else {
        script.remove();
        reject(new Error("Google Maps failed to initialize"));
      }
    }
    const ready = () =>
      finish(!!(host.google?.maps?.Map || host.google?.maps?.importLibrary));
    const timer = host.setTimeout(() => finish(false), 30000);
    try {
      host[callback] = ready;
      script.onerror = () => finish(false);
      doc.head.appendChild(script);
    } catch {
      finish(false);
    }
  });
}
function connect(state, options, requested) {
  if (state.request) {
    compatible(state.request, options);
    for (const name of requested) state.request.includes.add(name);
    return state.request.ready;
  }
  // Wait one microtask so concurrent consumers can share the first URL.
  const request = {
    signature: options.signature,
    includes: new Set([...options.libraries, ...requested]),
  };
  state.request = request;
  request.ready = Promise.resolve()
    .then(() => start(state, options, [...request.includes]))
    .catch((error) => {
      if (state.request === request) state.request = undefined;
      throw error;
    });
  return request.ready;
}
function library(state, options, name) {
  if (typeof name !== "string" || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(name))
    throw new TypeError("Invalid Maps library name");
  const api = connect(state, options, [name]);
  let entry = state.imports.get(name);
  if (!entry) {
    entry = api
      .then(({ maps }) => {
        if (maps.importLibrary) return maps.importLibrary(name);
        if (name === "maps" && maps.Map) return maps;
        if (name === "marker" && maps.Marker) return { Marker: maps.Marker };
        if (Object.hasOwn(maps, name) && maps[name]) return maps[name];
        throw new Error("Requested Maps library is unavailable");
      })
      .catch((error) => {
        state.imports.delete(name);
        throw error;
      });
    state.imports.set(name, entry);
  }
  return entry;
}
function importLibrary(name) {
  try {
    const state = page();
    return library(state, state.defaults ?? normalize({}), name);
  } catch (error) {
    return Promise.reject(error);
  }
}
class Loader {
  #config;
  #loads;
  constructor(options) {
    this.#config = normalize(options);
  }
  importLibrary(name) {
    try {
      return library(page(), this.#config, name);
    } catch (error) {
      return Promise.reject(error);
    }
  }
  load() {
    try {
      const state = page();
      const previous = this.#loads?.get(state);
      if (previous) return previous;
      const config = this.#config;
      const names = config.libraries.length ? config.libraries : ["maps"];
      const pending = Promise.all(
        names.map((name) => library(state, config, name)),
      ).then(
        () => state.window.google,
        (error) => {
          this.#loads.delete(state);
          throw error;
        },
      );
      this.#loads ??= new WeakMap();
      this.#loads.set(state, pending);
      return pending;
    } catch (error) {
      return Promise.reject(error);
    }
  }
}
exports.Loader = Loader;
exports.importLibrary = importLibrary;
exports.setOptions = setOptions;
