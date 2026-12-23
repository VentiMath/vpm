"use strict";
const React = require("react");
const client = require("react-dom/client");
const dom = require("vtesting-library-dom");

// A timer wait may overlap another wait or a nested act. Restore whichever
// environment is still active when a scope closes, even out of order.
const scopes = new Map();
let previous;
function environment(value) {
  if (!scopes.size) previous = globalThis.IS_REACT_ACT_ENVIRONMENT;
  const id = {};
  scopes.set(id, value);
  globalThis.IS_REACT_ACT_ENVIRONMENT = value;
  return () => {
    scopes.delete(id);
    let active = previous;
    for (const flag of scopes.values()) active = flag;
    globalThis.IS_REACT_ACT_ENVIRONMENT = active;
  };
}
function act(callback) {
  const leave = environment(true);
  let async = false;
  try {
    const result = React.act(() => {
      const value = callback();
      async = typeof value?.then === "function";
      return value;
    });
    if (async) return Promise.resolve(result).finally(leave);
    leave();
    return result;
  } catch (error) {
    leave();
    throw error;
  }
}
function flush(operation) {
  let outcome;
  act(() => {
    outcome = operation();
  });
  return outcome;
}
dom.configure({
  eventWrapper: flush,
  unstable_advanceTimersWrapper: flush,
  asyncWrapper: async (run) => {
    const leave = environment(false);
    try {
      const result = await run();
      // Allow continuations queued by a successful query to reach React
      // before the test starts its next synchronous assertion.
      await new Promise((resolve) => setTimeout(resolve, 0));
      return result;
    } finally {
      leave();
    }
  },
});
let strict = false;
function getConfig() {
  return { ...dom.getConfig(), reactStrictMode: strict };
}
function configure(options) {
  const { reactStrictMode, ...rest } =
    typeof options === "function" ? options(getConfig()) : options;
  if (reactStrictMode !== undefined) strict = reactStrictMode;
  dom.configure(rest);
}

// React delegates enter/leave and focus via bubbling over/out and in/out.
// Preserve the underlying DOM events for native listeners as well.
const fireEvent = Object.assign(
  (...args) => dom.fireEvent(...args),
  dom.fireEvent,
);
for (const family of ["mouse", "pointer"]) {
  for (const [local, bubble] of [
    ["Enter", "Over"],
    ["Leave", "Out"],
  ]) {
    fireEvent[family + local] = (...args) => {
      dom.fireEvent[family + local](...args);
      return dom.fireEvent[family + bubble](...args);
    };
  }
}
for (const [native, bubble] of [
  ["focus", "focusIn"],
  ["blur", "focusOut"],
]) {
  fireEvent[native] = (...args) => {
    dom.fireEvent[bubble](...args);
    return dom.fireEvent[native](...args);
  };
}
fireEvent.select = (node, init) => {
  node.focus();
  dom.fireEvent.keyUp(node, init);
  return dom.fireEvent.select(node, init);
};

const roots = new Map();
const owned = new Set();
function dispose(container, root) {
  if (roots.get(container) !== root) return;
  roots.delete(container);
  flush(() => root.unmount());
}
function cleanup() {
  const failures = [];
  for (const [host, root] of [...roots]) {
    try {
      dispose(host, root);
    } catch (e) {
      failures.push(e);
    }
  }
  for (const element of owned) element.remove();
  owned.clear();
  if (failures.length === 1) throw failures[0];
  if (failures.length)
    throw new AggregateError(failures, "React test cleanup failed");
}
function render(ui, options = {}) {
  if (options.legacyRoot)
    throw new TypeError("React 19 requires a client root");
  if (options.onUncaughtError)
    throw new TypeError("Errors from render are thrown to the test");
  const baseElement = options.baseElement ?? options.container ?? document.body;
  const container =
    options.container ??
    baseElement.appendChild(baseElement.ownerDocument.createElement("div"));
  if (!options.container) owned.add(container);
  const {
    wrapper,
    reactStrictMode = strict,
    onCaughtError,
    onRecoverableError,
  } = options;
  function tree(value) {
    if (wrapper) value = React.createElement(wrapper, null, value);
    return reactStrictMode
      ? React.createElement(React.StrictMode, null, value)
      : value;
  }
  let root = roots.get(container);
  function rerender(value) {
    if (roots.get(container) !== root)
      throw new Error("Cannot rerender an unmounted root");
    flush(() => root.render(tree(value)));
  }
  if (root) rerender(ui);
  else {
    const rootOptions = { onCaughtError, onRecoverableError };
    try {
      flush(() => {
        if (options.hydrate)
          root = client.hydrateRoot(container, tree(ui), rootOptions);
        else {
          root = client.createRoot(container, rootOptions);
          root.render(tree(ui));
        }
        roots.set(container, root);
      });
    } catch (e) {
      try {
        if (root) dispose(container, root);
      } finally {
        if (owned.delete(container)) container.remove();
      }
      throw e;
    }
  }
  return dom.getQueriesForElement(baseElement, options.queries, {
    container,
    baseElement,
    rerender,
    unmount: () => dispose(container, root),
    asFragment() {
      const range = container.ownerDocument.createRange();
      range.selectNodeContents(container);
      return range.createContextualFragment(container.innerHTML);
    },
    debug(nodes = baseElement, ...args) {
      for (const node of Array.isArray(nodes) ? nodes : [nodes])
        dom.logDOM(node, ...args);
    },
  });
}
function renderHook(hook, { initialProps, ...options } = {}) {
  const result = { current: undefined };
  function Probe({ input }) {
    const next = hook(input);
    // Only expose a committed render, never a suspended or discarded one.
    React.useLayoutEffect(() => {
      result.current = next;
    });
    return null;
  }
  const component = (input) => React.createElement(Probe, { input });
  const view = render(component(initialProps), options);
  return {
    result,
    rerender: (input) => view.rerender(component(input)),
    unmount: view.unmount,
  };
}
module.exports = {
  ...dom,
  act,
  cleanup,
  configure,
  fireEvent,
  getConfig,
  render,
  renderHook,
};
