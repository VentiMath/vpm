"use strict";
const { makeTheme } = require("./theme.cjs");

class HookError extends Error {
  name = "HookError";
}
// Only the synchronous call to a view needs an active context. All callbacks
// retain their own session, including callbacks from two different terminals.
let active;
function context() {
  if (!active) throw new HookError("Call hooks while rendering a prompt");
  return active;
}
function slot(kind) {
  const state = context(),
    index = state.index++;
  const cell = (state.cells[index] ??= { kind });
  if (cell.kind !== kind) throw new HookError("Prompt hooks changed order");
  return cell;
}
function changed(cell, deps) {
  const old = cell.deps;
  if (
    old &&
    deps &&
    old.length === deps.length &&
    old.every((x, i) => Object.is(x, deps[i]))
  )
    return false;
  cell.deps = deps;
  return true;
}
function useState(initial) {
  const state = context(),
    cell = slot("state");
  if (!cell.set) {
    cell.value = typeof initial === "function" ? initial() : initial;
    cell.set = (value) => {
      if (state.closed || Object.is(cell.value, value)) return;
      cell.value = value;
      state.invalidate();
    };
  }
  return [cell.value, cell.set];
}
function useRef(value) {
  const cell = slot("ref");
  return (cell.ref ??= { current: value });
}
function useMemo(compute, deps) {
  const cell = slot("memo");
  if (changed(cell, deps)) cell.value = compute();
  return cell.value;
}
function useEffect(effect, deps) {
  const cell = slot("effect");
  if (changed(cell, deps)) context().pending.push([cell, effect]);
}
function useKeypress(handler) {
  slot("keypress");
  context().keys.push(handler);
}
function usePrefix({ status = "idle", theme } = {}) {
  const { prefix, spinner } = theme ?? makeTheme();
  const [frame, setFrame] = useState(-1);
  useEffect(() => {
    if (status !== "loading" || !spinner?.frames.length) return;
    let i = 0;
    const timer = setInterval(
      () => setFrame(i++ % spinner.frames.length),
      spinner.interval,
    );
    return () => clearInterval(timer);
  }, [status, spinner?.interval, spinner?.frames.length]);
  if (status === "loading" && frame >= 0) return spinner.frames[frame];
  return typeof prefix === "string" ? prefix : (prefix[status] ?? prefix.idle);
}
function render(state, view, options, done) {
  const previous = active;
  state.index = 0;
  state.keys = [];
  state.pending = [];
  active = state;
  try {
    const frame = view(options, done);
    if (state.count !== undefined && state.index !== state.count)
      throw new HookError("Prompt hooks changed count");
    state.count = state.index;
    return frame;
  } finally {
    active = previous;
  }
}
function effects(state, rl) {
  for (const [cell, run] of state.pending) {
    if (state.closed) break;
    const old = cell.cleanup;
    cell.cleanup = undefined;
    old?.();
    if (state.closed) break;
    const cleanup = run(rl);
    if (typeof cleanup === "function") {
      if (state.closed) cleanup();
      else cell.cleanup = cleanup;
    }
  }
}
module.exports = {
  render,
  effects,
  HookError,
  useState,
  useRef,
  useMemo,
  useKeypress,
  useEffect,
  usePrefix,
};
