"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { pathToFileURL } = require("node:url");
const support = require("vsource-map-support");
function hook(t, opts) {
  t.after(() => support.uninstall());
  support.install({
    environment: "node",
    handleUncaughtExceptions: false,
    ...opts,
  });
}
const src = "/code/bundle.js";
const pos = (source = src, column = 0) => ({ source, line: 1, column });
const raw = (source = "src/text.ts") => ({
  version: 3,
  names: ["original"],
  sources: [source],
  sourcesContent: ["start\n   fail()"],
  mappings: "AACGA,E",
});
const ref = { source: "src/text.ts", line: 2, column: 3, name: "original" };
test("imports agree and the hook leaves exception handling alone", async (t) => {
  const esm = await import("vsource-map-support");
  assert.equal(esm.default, support);
  assert.equal(esm.install, support.install);
  const initial = Object.getOwnPropertyDescriptor(Error, "prepareStackTrace");
  const listeners = process.listeners("uncaughtException");
  t.after(() => support.uninstall());
  require("vsource-map-support/register");
  assert.notEqual(Error.prepareStackTrace, initial?.value);
  assert.deepEqual(process.listeners("uncaughtException"), listeners);
  support.uninstall();
  assert.ok(Array.isArray(require("node:util").getCallSites(4)));
  assert.deepEqual(
    Object.getOwnPropertyDescriptor(Error, "prepareStackTrace"),
    initial,
  );
});
test("a late or replaced Babel map supersedes a cached miss or hit", (t) => {
  let map = null;
  hook(t, {
    retrieveSourceMap: (file) =>
      file === src && map ? { url: null, map } : null,
    overrideRetrieveSourceMap: true,
  });
  const p = pos();
  assert.equal(support.mapSourcePosition(p), p);
  map = raw();
  assert.deepEqual(support.mapSourcePosition(p), ref);
  map = raw("new.ts");
  assert.deepEqual(support.mapSourcePosition(p), { ...ref, source: "new.ts" });
  map = null;
  assert.equal(support.mapSourcePosition(p), p);
});
test("missing, invalid and unmapped entries retain their generated location", (t) => {
  let map;
  hook(t, { retrieveSourceMap: () => ({ url: null, map }) });
  for (map of [
    "(",
    { version: 2 },
    { ...raw(), mappings: "!" },
    { ...raw(), mappings: "" },
  ]) {
    const p = pos();
    assert.equal(support.mapSourcePosition(p), p);
  }
  map = raw();
  for (const p of [pos(src, 2), pos(src, -1), pos("node:fs")])
    assert.equal(support.mapSourcePosition(p), p);
  support.install({
    retrieveSourceMap() {
      throw Error("provider");
    },
  });
  const p = pos();
  assert.equal(support.mapSourcePosition(p), p);
});
test("providers respect priority, override, and reset", (t) => {
  hook(t, { retrieveSourceMap: () => ({ url: null, map: raw() }) });
  support.install({ retrieveSourceMap: () => null });
  assert.deepEqual(support.mapSourcePosition(pos()), ref);
  support.install({
    retrieveSourceMap: () => null,
    overrideRetrieveSourceMap: true,
  });
  assert.equal(support.retrieveSourceMap(src), null);
  support.resetRetrieveHandlers();
  assert.equal(support.retrieveSourceMap(src), null);
});
test("inline and external file maps resolve from their own directories", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "vpm-stack-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "output.js"),
    mapFile = join(dir, "trace.map");
  const data = JSON.stringify(raw("α.ts"));
  writeFileSync(mapFile, data);
  for (const ref of [
    "trace.map",
    "data:application/json;charset=utf-8;base64," +
      Buffer.from(data).toString("base64"),
    "data:application/json," + encodeURIComponent(data),
  ]) {
    writeFileSync(
      file,
      "fn();\n//# sourceMappingURL=ignore.map\n/*# sourceMappingURL=" +
        ref +
        " */",
    );
    support.resetRetrieveHandlers();
    const result = support.retrieveSourceMap(file);
    assert.equal(result.map, data);
    assert.equal(
      support.mapSourcePosition(pos(file)).source,
      join(dir, "α.ts"),
    );
    const url = pathToFileURL(file).href;
    assert.equal(
      support.mapSourcePosition(pos(url)).source,
      new URL("α.ts", url).href.replace("%CE%B1", "α"),
    );
  }
});
test("wrapped frames report one-based columns, use embedded text and retain native methods", (t) => {
  hook(t, { retrieveSourceMap: () => ({ url: null, map: raw() }) });
  const frame = {
    getFileName: () => src,
    getLineNumber: () => 1,
    getColumnNumber: () => 1,
    getFunctionName: () => "run",
    check() {
      return this === frame;
    },
  };
  const mapped = support.wrapCallSite(frame);
  assert.equal(mapped.getFileName(), "src/text.ts");
  assert.equal(mapped.getLineNumber(), 2);
  assert.equal(mapped.getColumnNumber(), 4);
  assert.ok(mapped.check());
  assert.equal(String(mapped), "run (src/text.ts:2:4)");
  assert.equal(
    support.getErrorSource({ stack: "Error\n    at " + mapped }),
    "src/text.ts:2\n   fail()\n   ^",
  );
  assert.equal(
    support.wrapCallSite({ ...frame, isNative: () => true }).getFileName(),
    src,
  );
  assert.equal(
    support.wrapCallSite({ ...frame, isEval: () => true }).getFileName(),
    src,
  );
});
test("map retention is bounded and cached entries can be cleared", (t) => {
  let reads = 0;
  hook(t, {
    retrieveFile: () => {
      reads++;
      return null;
    },
  });
  const p = pos();
  support.mapSourcePosition(p);
  support.mapSourcePosition(p);
  assert.equal(reads, 1);
  for (let i = 0; i < 64; i++) support.mapSourcePosition(pos("file" + i));
  support.mapSourcePosition(p);
  assert.equal(reads, 66);
});
test("cleanup restores a custom formatter and respects a later owner", (t) => {
  const initial = Object.getOwnPropertyDescriptor(Error, "prepareStackTrace");
  t.after(() => {
    support.uninstall();
    if (initial?.writable) Error.prepareStackTrace = initial.value;
    if (initial) Object.defineProperty(Error, "prepareStackTrace", initial);
    else delete Error.prepareStackTrace;
  });
  const format = (_, frames) => "frames " + frames.length;
  Error.prepareStackTrace = format;
  support.install();
  assert.match(new Error("custom").stack, /^frames /);
  support.uninstall();
  assert.equal(Error.prepareStackTrace, format);
  assert.match(new Error("after uninstall").stack, /^frames /);
  support.install();
  const replacement = () => "other";
  Error.prepareStackTrace = replacement;
  support.uninstall();
  assert.equal(Error.prepareStackTrace, replacement);
});
test("drive paths resolve from the external map on all hosts", (t) => {
  hook(t, {
    retrieveSourceMap: () => ({
      url: "D:\\app\\dist\\main.js.map",
      map: raw("../src/x.ts"),
    }),
  });
  assert.equal(support.mapSourcePosition(pos()).source, "D:\\app\\src\\x.ts");
});
