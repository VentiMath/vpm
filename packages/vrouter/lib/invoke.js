"use strict";
const deprecate = require("vdepd")("router");
const channel = require("node:diagnostics_channel").tracingChannel(
  "express.router.request",
);
// Shared across separately loaded copies. It lives on the request, never on an
// Error (which can be reused concurrently by unrelated requests).
const origin = Symbol.for("vrouter.error-origin");
const signal = (value) => !value || value === "route" || value === "router";
function mark(req, error) {
  req[origin] = signal(error) ? undefined : error;
}
// Keep distinct warning sites: depd deduplicates by location, not message.
function warnThenable(kind) {
  if (kind === "parameters")
    deprecate("parameters that are Promise-like are deprecated, use a native Promise instead");
  else
    deprecate("handlers that are Promise-like are deprecated, use a native Promise instead");
}
function invoke(fn, args, next, kind = "handlers", context) {
  const req = context ? context.req : args[0];
  const traced =
    context &&
    (channel.start.hasSubscribers ||
      channel.end.hasSubscribers ||
      channel.error.hasSubscribers ||
      channel.asyncStart.hasSubscribers ||
      channel.asyncEnd.hasSubscribers);
  if (!traced) {
    try {
      const result = Reflect.apply(fn, undefined, args),
        then =
          result != null &&
          (typeof result === "object" || typeof result === "function")
            ? result.then
            : null;
      if (typeof then === "function") {
        if (!(result instanceof Promise))
          warnThenable(kind);
        Reflect.apply(then, result, [
          () => {},
          (error) => {
            error = error || new Error("Rejected promise");
            mark(req, error);
            next(error);
          },
        ]);
      }
    } catch (error) {
      mark(req, error);
      next(error);
    }
    return;
  }
  const ctx = traced ? context : null;
  const incoming = context && context.incomingError;
  let sync = true,
    settled = false;
  function forward(error) {
    if (!signal(error)) {
      const repeated = req[origin] === error || incoming === error;
      mark(req, error);
      if (ctx) {
        ctx.error = error;
        if (!repeated) channel.error.publish(ctx);
      }
    } else mark(req);
    return next(error);
  }
  args[context && context.errorHandler ? 3 : 2] = forward;
  function settle(value, failed, forwarded = false) {
    if (settled) return;
    settled = true;
    const complete = () => {
      if (ctx) {
        if (failed && !signal(value)) ctx.error = value;
        else if (!failed) ctx.result = value;
        if (failed && !forwarded) forward(value);
        channel.asyncStart.runStores(ctx, () => channel.asyncEnd.publish(ctx));
      } else if (failed && !forwarded) forward(value);
    };
    if (sync) queueMicrotask(complete);
    else complete();
  }
  function execute() {
    try {
      const result = Reflect.apply(fn, undefined, args);
      const then =
        result != null &&
        (typeof result === "object" || typeof result === "function")
          ? result.then
          : null;
      if (typeof then === "function") {
        if (ctx) {
          delete ctx.error;
          delete ctx.result;
        }
        if (!(result instanceof Promise))
          warnThenable(kind);
        try {
          Reflect.apply(then, result, [
            (value) => settle(value, false),
            (error) => {
              error = error || new Error("Rejected promise");
              if (settled) forward(error);
              else settle(error, true);
            },
          ]);
        } catch (error) {
          if (settled) forward(error);
          else if (kind === "parameters") {
            forward(error);
            if (ctx) delete ctx.error;
            settle(error, true, true);
          } else settle(error || new Error("Rejected promise"), true);
        }
      } else if (ctx) ctx.result = result;
    } catch (error) {
      if (ctx && signal(error)) ctx.result = undefined;
      forward(error);
    } finally {
      if (ctx) channel.end.publish(ctx);
      sync = false;
    }
  }
  return ctx ? channel.start.runStores(ctx, execute) : execute();
}
invoke.mark = mark;
module.exports = invoke;
