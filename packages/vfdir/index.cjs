"use strict";
const walk = require("./walk.cjs");
const picomatch = require("vpicomatch");

class fdir {
  constructor(options = {}) {
    if (options.group || options.onlyCounts)
      throw new TypeError("vfdir returns path lists only");
    this.options = { ...options, filters: [...(options.filters ?? [])] };
  }
  withBasePath() {
    this.options.includeBasePath = true;
    return this;
  }
  withRelativePaths() {
    this.options.relativePaths = true;
    return this;
  }
  withDirs() {
    this.options.includeDirs = true;
    return this;
  }
  onlyDirs() {
    this.options.excludeFiles = true;
    return this.withDirs();
  }
  withMaxDepth(depth) {
    this.options.maxDepth = depth;
    return this;
  }
  withMaxFiles(limit) {
    this.options.maxFiles = limit;
    return this;
  }
  withFullPaths() {
    this.options.resolvePaths = true;
    return this.withBasePath();
  }
  withErrors() {
    this.options.suppressErrors = false;
    return this;
  }
  withSymlinks({ resolvePaths = true } = {}) {
    this.options.resolveSymlinks = true;
    this.options.useRealPaths = resolvePaths;
    return this.withFullPaths();
  }
  withPathSeparator(separator) {
    if (separator !== "/" && separator !== "\\")
      throw new TypeError("Expected a path separator");
    this.options.pathSeparator = separator;
    return this;
  }
  normalize() {
    this.options.normalizePath = true;
    return this;
  }
  withAbortSignal(signal) {
    this.options.signal = signal;
    return this;
  }
  filter(test) {
    this.options.filters.push(test);
    return this;
  }
  exclude(predicate) {
    this.options.exclude = predicate;
    return this;
  }
  withGlobFunction(factory) {
    this.options.globFunction = factory;
    return this;
  }
  glob(...patterns) {
    return this.globWithOptions(patterns);
  }
  globWithOptions(patterns, ...args) {
    const custom = this.options.globFunction;
    const test = custom
      ? custom(patterns, ...args)
      : picomatch(patterns, args[0] ?? { dot: true });
    return this.filter((value) => test(value));
  }
  crawl(root = ".") {
    const options = { ...this.options, filters: this.options.filters.slice() };
    return {
      sync: () => walk.sync(root, options),
      withPromise: () => walk.asynchronous(root, options),
      withCallback(cb) {
        walk.asynchronous(root, options).then(
          (value) => cb(null, value),
          (err) => cb(err, []),
        );
      },
    };
  }
}
module.exports = { fdir };
