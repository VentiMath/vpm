"use strict";
const { readFileSync, statSync } = require("node:fs");
const { isAbsolute, resolve, dirname, win32 } = require("node:path");
const { fileURLToPath } = require("node:url");
const { SourceMapConsumer } = require("vsource-map");

const providers = [];
const maps = new Map();
const scheme = /^[a-z][\w+.-]*:/i;
let previous;
let recent;
function clearMaps() {
  recent = undefined;
  maps.clear();
}
function read(source) {
  for (const provider of providers) {
    const data = provider.retrieveFile?.(source);
    if (data != null) return data;
    if (provider.overrideRetrieveFile) return null;
  }
  if (source.startsWith("file:")) source = fileURLToPath(source);
  if (!isAbsolute(source)) return null;
  const info = statSync(source, { throwIfNoEntry: false });
  if (!info?.isFile() || info.size > 16 * 1024 * 1024) return null;
  return readFileSync(source, "utf8");
}

function supplied(source) {
  for (let i = 0; i < providers.length; i++) {
    const provider = providers[i];
    const result = provider.retrieveSourceMap?.(source);
    if (result != null) return result;
    if (provider.overrideRetrieveSourceMap) return null;
  }
}
function discover(source) {
  const text = read(source);
  if (!text) return null;
  let ref;
  for (const match of text.matchAll(
    /(?:\/\/|\/\*)[#@][ \t]*sourceMappingURL\s*=\s*([^\s*]+)/g,
  ))
    ref = match[1];
  if (!ref) return null;
  if (ref.startsWith("data:")) {
    const comma = ref.indexOf(",");
    if (comma < 0) return null;
    const body = ref.slice(comma + 1);
    const map = /;base64$/i.test(ref.slice(0, comma))
      ? Buffer.from(body, "base64").toString("utf8")
      : decodeURIComponent(body);
    return { url: source, map };
  }
  const url =
    scheme.test(ref) || isAbsolute(ref)
      ? ref
      : scheme.test(source) && !isAbsolute(source)
        ? new URL(ref, source).href
        : resolve(dirname(source), ref);
  const map = read(url);
  return map ? { url, map } : null;
}
function retrieveSourceMap(source) {
  try {
    const direct = supplied(source);
    return direct === undefined ? discover(source) : direct;
  } catch {
    return null;
  }
}

// Babel can register a new map after an earlier miss or recompile the same
// filename. Query its provider first and reuse only the matching payload.
function consumerFor(source) {
  const direct = supplied(source);
  if (direct === null) {
    if (maps.delete(source) && recent?.source === source) recent = undefined;
    return null;
  }
  // Adjacent frames often refer to the same module.
  const old = recent?.source === source ? recent : maps.get(source);
  if (old && direct?.map === old.payload && direct?.url === old.url) {
    recent = old;
    return old.consumer;
  }
  return loadConsumer(source, direct);
}
function loadConsumer(source, direct) {
  const result = direct === undefined ? discover(source) : direct;
  const url = result?.url;
  const drive = typeof url === "string" && /^[a-z]:[\\/]/i.test(url);
  const consumer = result?.map
    ? new SourceMapConsumer(result.map, drive ? null : url)
    : null;
  if (drive && consumer) {
    // Drive paths are filesystem locations, not URI schemes.
    consumer.sources = consumer.sources.map((file) =>
      scheme.test(file) ? file : win32.resolve(win32.dirname(url), file),
    );
  }
  if (maps.size >= 64 && !maps.has(source))
    maps.delete(maps.keys().next().value);
  recent = { source, consumer, payload: direct?.map, url: direct?.url };
  maps.set(source, recent);
  return consumer;
}
function mapSourcePosition(location) {
  const { source, line, column } = location;
  if (!source || source.startsWith("node:")) return location;
  try {
    const consumer = consumerFor(source);
    if (consumer) {
      const mapped = consumer.originalPositionFor({ line, column });
      if (mapped.source != null) return mapped;
    }
  } catch {
    // Diagnostics must not hide the original exception on an invalid map.
  }
  return location;
}

function mappedFrame(frame) {
  if (frame.isNative?.() || frame.isEval?.()) return null;
  const source = frame.getFileName?.() || frame.getScriptNameOrSourceURL?.();
  const line = frame.getLineNumber(),
    column = frame.getColumnNumber();
  if (!source || !line || !column) return null;
  const original = { source, line, column: column - 1 };
  const result = mapSourcePosition(original);
  return result === original ? null : result;
}
function wrapCallSite(frame, callerName, position = mappedFrame(frame)) {
  if (!position) return frame;
  const { source, line, column } = position;
  const name = callerName || frame.getFunctionName?.();
  const overrides = {
    getFileName: () => source,
    getScriptNameOrSourceURL: () => source,
    getLineNumber: () => line,
    getColumnNumber: () => column + 1,
    getFunctionName: () => name,
    toString() {
      const location = source + ":" + line + ":" + (column + 1);
      return name
        ? (frame.isConstructor?.() ? "new " : "") + name + " (" + location + ")"
        : location;
    },
  };
  // Native CallSite methods require their original receiver.
  return new Proxy(frame, {
    get(target, key) {
      if (Object.hasOwn(overrides, key)) return overrides[key];
      const value = target[key];
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
function prepare(error, frames) {
  const out = frames.slice();
  let caller;
  for (let i = frames.length - 1; i >= 0; i--) {
    const position = mappedFrame(frames[i]);
    out[i] = wrapCallSite(frames[i], caller, position);
    caller = position?.name;
  }
  if (typeof previous?.value === "function")
    return previous.value.call(Error, error, out);
  return [
    Error.prototype.toString.call(error),
    ...out.map((site) => "    at " + site),
  ].join("\n");
}

function getErrorSource(error) {
  const location = error.stack?.split("\n").find((s) => /^\s*at /.test(s));
  const match = location?.match(/(?:\(|^\s*at )([^()]+):(\d+):(\d+)\)?$/);
  if (!match) return null;
  const [, file, row, col] = match;
  try {
    let content;
    for (const { consumer } of maps.values()) {
      content = consumer?.sourceContentFor(file, true);
      if (content != null) break;
    }
    const text = (content ?? read(file))?.split(/\r?\n/)[Number(row) - 1];
    if (text == null || Number(col) > text.length + 1) return null;
    return (
      file + ":" + row + "\n" + text + "\n" + " ".repeat(Number(col) - 1) + "^"
    );
  } catch {
    return null;
  }
}
function resetRetrieveHandlers() {
  providers.length = 0;
  clearMaps();
}
function uninstall() {
  if (Error.prepareStackTrace === prepare) {
    // Bun also tracks this formatter internally. Redefining the descriptor
    // alone restores the visible value but leaves util.getCallSites broken.
    if (
      previous?.writable &&
      Object.getOwnPropertyDescriptor(Error, "prepareStackTrace")?.writable
    )
      Error.prepareStackTrace = previous.value;
    if (previous) Object.defineProperty(Error, "prepareStackTrace", previous);
    else delete Error.prepareStackTrace;
  }
  previous = undefined;
  resetRetrieveHandlers();
}
function install(options = {}) {
  if (options.environment && !["node", "auto"].includes(options.environment))
    throw new TypeError("Expected a Node environment");
  if (options.hookRequire || options.handleUncaughtExceptions)
    throw new TypeError("Module and process interception are unsupported");
  if (Error.prepareStackTrace !== prepare) {
    previous = Object.getOwnPropertyDescriptor(Error, "prepareStackTrace");
    Error.prepareStackTrace = prepare;
  }
  if (
    options.retrieveSourceMap ||
    options.retrieveFile ||
    options.overrideRetrieveFile ||
    options.overrideRetrieveSourceMap
  ) {
    providers.unshift(options);
  }
  clearMaps();
}
module.exports = {
  install,
  uninstall,
  resetRetrieveHandlers,
  retrieveSourceMap,
  mapSourcePosition,
  wrapCallSite,
  getErrorSource,
};
