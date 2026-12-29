"use strict";
const { posix } = require("node:path");
const {
  SourceMapGenerator,
  SourceMapConsumer: FlatConsumer,
} = require("vsource-map-js");
const authority = /^(?:[a-z][\w+.-]*:)?\/\/[^/]*/i;
function normalize(path) {
  const prefix = authority.exec(path)?.[0];
  if (!prefix) return posix.normalize(path);
  const body = path.slice(prefix.length);
  return body ? prefix + posix.normalize(body) : prefix;
}

// Map paths are slash-separated on every host. Preserve the spelling of
// URL authorities and spaces in source names when joining map directories.
function locate(name, root, base) {
  let source = normalize(name);
  if (root && !authority.test(source)) {
    const prefix = root.endsWith("/") ? root : root + "/";
    if (!root.startsWith("/") || !source.startsWith(prefix))
      source = normalize(prefix + source);
  }
  if (!base || authority.test(source)) return source;
  const origin = authority.exec(base)?.[0] ?? "";
  const file = base.slice(origin.length).split(/[?#]/, 1)[0];
  return (
    origin +
    (source.startsWith("/")
      ? source
      : posix.join(posix.dirname(file || "/"), source))
  );
}
class SourceMapConsumer extends FlatConsumer {
  constructor(input, mapURL) {
    const map =
      typeof input === "string"
        ? JSON.parse(input.replace(/^\)\]\}'[^\n]*\n/, ""))
        : input;
    if (!map || !Array.isArray(map.sources) || map.sections != null)
      throw new TypeError("Expected a flat source map");
    const root = map.sourceRoot ? normalize(map.sourceRoot) : null;
    const raw = map.sources.slice();
    super({
      ...map,
      sourceRoot: null,
      sources:
        root || mapURL
          ? raw.map((source) => locate(source, root, mapURL))
          : raw,
      names: map.names?.slice(),
      sourcesContent: map.sourcesContent?.slice(),
    });
    this.sourceRoot = root;
    this.rawSources = raw;
  }
  static fromSourceMap(generator) {
    return new SourceMapConsumer(generator.toJSON());
  }
  hasContentsOfAllSources() {
    return (
      this.sourcesContent != null &&
      this.sources.every((_, i) => this.sourcesContent[i] != null)
    );
  }
}
exports.SourceMapGenerator = SourceMapGenerator;
exports.SourceMapConsumer = SourceMapConsumer;
