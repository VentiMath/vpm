"use strict";
const {
  read,
  getNodeText,
  getRoles,
  getDefaultNormalizer,
  isInaccessible,
} = require("./queries.cjs");
function prettyDOM(
  node = globalThis.document?.body,
  limit = 7000,
  options = {},
) {
  if (!node) return "";
  if (node.nodeType === 9) node = node.documentElement;
  if (!limit) return "";
  const ignore = config.defaultIgnore;
  let copy = node;
  // Avoid cloning large live documents for routine assertion output.
  if (options.filterNode || (ignore && node.querySelector(ignore))) {
    copy = node.cloneNode(true);
    for (const el of copy.querySelectorAll(options.filterNode ? "*" : ignore)) {
      if (!options.filterNode || !options.filterNode(el)) el.remove();
    }
  }
  const value =
    copy.outerHTML ??
    Array.from(copy.childNodes, (n) => n.outerHTML ?? n.textContent).join("");
  return value.length <= limit ? value : value.slice(0, limit) + "...";
}
function logDOM(...args) {
  console.log(prettyDOM(...args));
}
const invoke = (fn) => fn();
const config = {
  testIdAttribute: "data-testid",
  defaultIgnore: "script, style",
  defaultHidden: false,
  asyncUtilTimeout: 1000,
  asyncWrapper: invoke,
  eventWrapper: invoke,
  unstable_advanceTimersWrapper: invoke,
  computedStyleSupportsPseudoElements: false,
  throwSuggestions: false,
  showOriginalStackTrace: false,
  getElementError(message, root) {
    const error = new Error(message + "\n\n" + prettyDOM(root));
    error.name = "TestingLibraryElementError";
    return error;
  },
};
function getConfig() {
  return { ...config };
}
function configure(options) {
  Object.assign(
    config,
    typeof options === "function" ? options(getConfig()) : options,
  );
}
const { fireEvent, createEvent } = require("./events.cjs")(config);
const { waitFor, waitForElementToBeRemoved } = require("./async.cjs")(config);
const queries = {};
for (const kind of [
  "Role",
  "Text",
  "LabelText",
  "DisplayValue",
  "TestId",
  "PlaceholderText",
  "Title",
  "AltText",
]) {
  for (const many of [false, true]) {
    const suffix = (many ? "AllBy" : "By") + kind;
    function select(root, query, options, required, quiet = false) {
      const matches = read(root, kind, query, options ?? {}, config);
      const multiple = !many && matches.length > 1;
      if (multiple || (required && !matches.length)) {
        const message =
          (multiple ? "Found multiple elements" : "Unable to find an element") +
          " by " +
          kind +
          ": " +
          String(query) +
          (options?.name != null ? " with name " + String(options.name) : "");
        if (quiet) throw new Error(message);
        throw config.getElementError(message, root);
      }
      return many ? matches : (matches[0] ?? null);
    }
    queries["query" + suffix] = (root, query, options) =>
      select(root, query, options, false);
    queries["get" + suffix] = (root, query, options) =>
      select(root, query, options, true);
    queries["find" + suffix] = (root, query, options, asyncOptions) =>
      waitFor(() => select(root, query, options, true, true), {
        container: root,
        onTimeout: (e) => config.getElementError(e.message, root),
        ...asyncOptions,
      });
  }
}
function getQueriesForElement(root, helpers = queries, bindings = {}) {
  for (const [name, fn] of Object.entries(helpers))
    bindings[name] = fn.bind(null, root);
  return bindings;
}
function logRoles(root, opts) {
  for (const [role, nodes] of Object.entries(getRoles(root, opts)))
    console.log(role, nodes.map((n) => prettyDOM(n)).join("\n"));
}
const screen = {
  debug: (node, max, opts) => {
    for (const el of Array.isArray(node) ? node : [node]) logDOM(el, max, opts);
  },
};
for (const [key, fn] of Object.entries(queries)) {
  screen[key] = (...args) => {
    const body = globalThis.document?.body;
    if (!body) throw new TypeError("screen requires a document with a body");
    return fn(body, ...args);
  };
}
module.exports = {
  ...queries,
  queries,
  getDefaultNormalizer,
  getNodeText,
  within: getQueriesForElement,
  getQueriesForElement,
  getRoles,
  isInaccessible,
  logRoles,
  prettyDOM,
  logDOM,
  screen,
  createEvent,
  fireEvent,
  configure,
  getConfig,
  waitFor,
  waitForElementToBeRemoved,
};
