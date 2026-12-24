"use strict";
const { SyncHook, AsyncSeriesBailHook, AsyncSeriesHook } = require("vtapable");
const CachedInputFileSystem = require("./filesystem.cjs");
const createLookup = require("./lookup.cjs");
const supported = new Set([
  "fileSystem",
  "useSyncFileSystemCalls",
  "extensions",
  "mainFields",
  "mainFiles",
  "conditionNames",
  "modules",
  "symlinks",
  "fullySpecified",
]);
class Resolver {
  constructor(options) {
    for (const key of Object.keys(options))
      if (!supported.has(key))
        throw new TypeError("Unsupported resolver option: " + key);
    if (options.useSyncFileSystemCalls === false)
      throw new TypeError("Only synchronous file probes are supported");
    const resolve = new AsyncSeriesBailHook(["request", "context"], "resolve");
    this.hooks = {
      resolve,
      result: new AsyncSeriesHook(["result", "context"], "result"),
      resolveStep: new SyncHook(["hook", "request"], "resolveStep"),
      noResolve: new SyncHook(["request", "error"], "noResolve"),
    };
    resolve.tap({ name: "lookup", stage: 1000 }, createLookup(options));
  }
  resolve(context, base, request, tracking, done) {
    if (typeof tracking === "function") {
      done = tracking;
      tracking = {};
    }
    const input = { context, path: base, request };
    const hooks = this.hooks;
    if (
      !base ||
      typeof base !== "string" ||
      typeof request !== "string" ||
      !request
    ) {
      done(new TypeError("Expected a base directory and a request"));
      return;
    }
    try {
      hooks.resolveStep.call(hooks.resolve, input);
    } catch (e) {
      done(e);
      return;
    }
    hooks.resolve.callAsync(input, tracking || {}, (error, hit) => {
      if (error || !hit) {
        error ??= new Error("Can't resolve " + request);
        try {
          hooks.noResolve.call(input, error);
        } catch (e) {
          done(e);
          return;
        }
        done(error);
        return;
      }
      function finish(err) {
        if (err) done(err);
        else
          done(null, hit.path + (hit.query || "") + (hit.fragment || ""), hit);
      }
      if (hooks.result.isUsed())
        hooks.result.callAsync(hit, tracking || {}, finish);
      else finish();
    });
  }
  resolveSync(context, base, request) {
    let settled = false,
      error,
      result;
    this.resolve(context, base, request, {}, (err, value) => {
      settled = true;
      error = err;
      result = value;
    });
    if (!settled) throw new Error("Asynchronous tap used with resolveSync");
    if (error) throw error;
    return result;
  }
}
const ResolverFactory = {
  createResolver(options = {}) {
    return new Resolver(options);
  },
};
module.exports = { CachedInputFileSystem, ResolverFactory };
