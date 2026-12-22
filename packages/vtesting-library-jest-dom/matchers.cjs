"use strict";
const redent = require("vredent");

// Use the node's own realm, including when the runner has no global DOM.
function check(node, matcher, anyNode = false) {
  const view = (node?.ownerDocument ?? node)?.defaultView;
  if (!view || !(node instanceof (anyNode ? view.Node : view.Element))) {
    throw new TypeError(
      matcher + " requires a DOM " + (anyNode ? "node" : "element"),
    );
  }
}
function show(ctx, value) {
  // Bun's formatter requires the original receiver. Do not pass it as a callback.
  if (ctx.utils?.stringify) return String(ctx.utils.stringify(value));
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}
function report(ctx, name, expected, received) {
  const negated = ctx.isNot;
  return (
    "expect(element)." +
    (negated ? "not." : "") +
    name +
    "\n\n" +
    (negated ? "Expected to exclude" : "Expected") +
    "\n" +
    redent(expected, 2) +
    "\nReceived\n" +
    redent(received, 2)
  );
}
function toHaveAttribute(element, key, expected) {
  check(element, "toHaveAttribute");
  const actual = element.getAttribute(key);
  const pass =
    actual !== null &&
    (expected === undefined || this.equals(actual, expected));
  return {
    pass,
    message: () =>
      report(
        this,
        "toHaveAttribute",
        expected === undefined ? key : key + "=" + show(this, expected),
        actual === null
          ? "missing attribute " + show(this, key)
          : key + "=" + show(this, actual),
      ),
  };
}
function compared(ctx, name, pass, expected, received) {
  return {
    pass,
    message: () => report(ctx, name, show(ctx, expected), show(ctx, received)),
  };
}
function matches(text, pattern) {
  if (typeof pattern === "string") return text.includes(pattern);
  // Leave the caller's RegExp.lastIndex alone across repeated assertions.
  return new RegExp(pattern.source, pattern.flags).test(text);
}
function toHaveTextContent(node, expected, options) {
  check(node, "toHaveTextContent", true);
  const raw = node.textContent ?? "";
  const text =
    options?.normalizeWhitespace === false
      ? raw.replaceAll("\u00a0", " ")
      : raw.replace(/\s+/g, " ").trim();
  return compared(
    this,
    "toHaveTextContent",
    expected === "" ? !text : matches(text, expected),
    expected,
    text,
  );
}
function words(value) {
  return value.match(/\S+/g) ?? [];
}
function toHaveClass(node, ...args) {
  check(node, "toHaveClass");
  const last = args.at(-1);
  const exact =
    last && typeof last === "object" && "exact" in last && args.pop().exact;
  const actual = words(node.getAttribute("class") ?? "");
  const expected = args.flatMap((arg) =>
    typeof arg === "string" ? words(arg) : [arg],
  );
  if (exact && expected.some((arg) => typeof arg !== "string"))
    throw new TypeError("Exact class matching needs literal names");
  const pass = expected.length
    ? (!exact || actual.length === expected.length) &&
      expected.every((arg) =>
        typeof arg === "string"
          ? actual.includes(arg)
          : actual.some((token) => matches(token, arg)),
      )
    : exact
      ? actual.length === 0
      : !!this.isNot && actual.length > 0;
  return compared(this, "toHaveClass", pass, expected, actual);
}
function condition(ctx, name, pass, wanted, other) {
  return {
    pass,
    message: () => report(ctx, name, wanted, pass ? wanted : other),
  };
}
function toBeInTheDocument(node) {
  if (!(node === null && this.isNot)) check(node, "toBeInTheDocument");
  return condition(
    this,
    "toBeInTheDocument",
    !!node && node.getRootNode({ composed: true }) === node.ownerDocument,
    "in document",
    "outside document",
  );
}
function toContainElement(parent, child) {
  check(parent, "toContainElement");
  if (child !== null) check(child, "toContainElement");
  return condition(
    this,
    "toContainElement",
    parent.contains(child),
    "contains element",
    "element absent",
  );
}
function toBeEmptyDOMElement(node) {
  check(node, "toBeEmptyDOMElement");
  let child = node.firstChild;
  while (child?.nodeType === 8) child = child.nextSibling;
  return condition(
    this,
    "toBeEmptyDOMElement",
    !child,
    "empty element",
    "element with content",
  );
}
function toHaveFocus(node) {
  check(node, "toHaveFocus");
  return condition(
    this,
    "toHaveFocus",
    node.ownerDocument.activeElement === node,
    "focused element",
    "element without focus",
  );
}
function readGroup(controls) {
  if (!controls) return undefined;
  const [first] = controls;
  if (controls.some((node) => node.type !== first.type))
    throw new TypeError("Cannot group controls with different types");
  switch (first.type) {
    case "radio":
      return controls.find((node) => node.checked)?.value;
    case "checkbox":
      return controls.length === 1
        ? first.checked
        : controls.filter((node) => node.checked).map((node) => node.value);
    case "select-multiple":
      return Array.from(first.selectedOptions, (item) => item.value);
    case "select-one":
      return first.selectedIndex < 0 ? undefined : first.value;
    case "number":
      return first.value === "" ? null : Number(first.value);
    default:
      return first.value;
  }
}
function toHaveFormValues(form, expected) {
  check(form, "toHaveFormValues");
  if (!form.elements)
    throw new TypeError("toHaveFormValues requires a form or fieldset");
  // Native form membership includes controls outside the form. Map literal
  // names directly, including quotes, punctuation and prototype keys.
  const byName = new Map();
  for (const field of form.elements) {
    if (!field.name || !Object.hasOwn(expected, field.name)) continue;
    const group = byName.get(field.name);
    if (group) group.push(field);
    else byName.set(field.name, [field]);
  }
  const actual = Object.create(null);
  let pass = true;
  for (const [name, wanted] of Object.entries(expected)) {
    const value = (actual[name] = readGroup(byName.get(name)));
    if (Array.isArray(value) && Array.isArray(wanted)) {
      if (
        value.length !== wanted.length ||
        !this.equals([...value].sort(), [...wanted].sort())
      )
        pass = false;
    } else if (!this.equals(value, wanted)) pass = false;
  }
  return compared(this, "toHaveFormValues", pass, expected, actual);
}
module.exports = {
  toHaveAttribute,
  toHaveTextContent,
  toHaveClass,
  toBeInTheDocument,
  toBeEmptyDOMElement,
  toContainElement,
  toHaveFocus,
  toHaveFormValues,
};
