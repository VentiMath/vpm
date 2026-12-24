"use strict";
const { copy, config, change } = require("./config.cjs");
// One session per committed host. Apex render/update promises settle in
// sequence. While busy retain just the newest requested combination.
module.exports = function session(element, load, fail) {
  let chart,
    ref,
    Engine,
    rendered,
    requested,
    disposed = false,
    running = false;
  function release() {
    if (ref && ref.current === chart) ref.current = null;
  }
  function destroy() {
    release();
    const old = chart;
    chart = rendered = undefined;
    old?.destroy();
  }
  async function flush() {
    running = true;
    try {
      Engine ??= await load();
      while (!disposed && requested) {
        const next = requested;
        requested = undefined;
        const how = rendered ? change(rendered, next) : "replace";
        if (how === "replace") {
          destroy();
          chart = new Engine(element, config(next));
          if (ref) ref.current = chart;
          await chart.render();
        } else if (how === "options") {
          // Leave the engine’s existing data in place for style-only edits.
          await chart.updateOptions(
            config(next, rendered.series !== next.series),
          );
        } else if (how === "series") {
          await chart.updateSeries(copy(next.series));
        }
        if (!disposed) rendered = next;
      }
    } catch (error) {
      if (!disposed) {
        requested = undefined;
        fail(error);
      }
    } finally {
      running = false;
    }
  }
  return {
    update(next, chartRef) {
      if (disposed) return;
      if (chartRef !== ref) {
        release();
        ref = chartRef;
        if (ref) ref.current = chart ?? null;
      }
      requested = next;
      if (!running) void flush();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      requested = undefined;
      destroy();
      ref = null;
    },
  };
};
