"use strict";
const { getRole, isDisabled } = require("./roles.cjs");
const namedByText = new Set(
  "button cell checkbox columnheader gridcell heading link menuitem menuitemcheckbox menuitemradio option radio row rowheader switch tab tooltip treeitem".split(
    " ",
  ),
);
const unnamed = new Set(
  "caption code deletion emphasis generic insertion paragraph strong subscript superscript".split(
    " ",
  ),
);
const textInputs = new Set(["textbox", "searchbox"]);
const ranges = new Set([
  "slider",
  "progressbar",
  "scrollbar",
  "spinbutton",
  "meter",
]);
const plain = (text) => text.trim().replace(/\s+/g, " ");

function css(node, options, pseudo) {
  if (options?.getComputedStyle) return options.getComputedStyle(node, pseudo);
  return node.ownerDocument.defaultView.getComputedStyle(node, pseudo);
}
function excluded(node) {
  return (
    node.hasAttribute("hidden") || node.getAttribute("aria-hidden") === "true"
  );
}
function invisible(style) {
  return style.visibility === "hidden" || style.visibility === "collapse";
}
function isSubtreeInaccessible(node, options) {
  return excluded(node) || css(node, options).display === "none";
}
function isInaccessible(node, options) {
  const current = css(node, options);
  if (invisible(current)) return true;
  for (let el = node; el; el = el.parentElement) {
    if (
      options?.isSubtreeInaccessible
        ? options.isSubtreeInaccessible(el)
        : excluded(el) ||
          (el === node ? current : css(el, options)).display === "none"
    )
      return true;
  }
  return false;
}

// Look up literal IDs in the element's own tree. Preserve author order, even
// when it differs from the document order, and ignore broken references.
function references(el, attr) {
  const ids = el.getAttribute(attr)?.trim();
  if (!ids) return [];
  const scope = el.getRootNode();
  const result = new Set();
  for (const id of ids.split(/\s+/)) {
    const found = scope.getElementById?.(id);
    if (found) result.add(found);
  }
  return [...result];
}
function child(el, tag) {
  for (const item of el.children) if (item.localName === tag) return item;
}
function embedded(el, role) {
  if (textInputs.has(role)) return el.value ?? el.textContent;
  if (ranges.has(role))
    return (
      el.getAttribute("aria-valuetext") ||
      el.getAttribute("aria-valuenow") ||
      el.getAttribute("value") ||
      ""
    );
  if (role === "combobox" || role === "listbox") {
    if (el.localName === "input") return el.value;
    const selected =
      el.selectedOptions ??
      el.querySelectorAll('[role="option"][aria-selected="true"]');
    return Array.from(selected, (option) => option.textContent).join(" ");
  }
}

// A walk lives for a single query. Neither the text nor style of an element
// is assumed to survive a render, a locale change or a visibility toggle.
function walk(root, options, description) {
  const useName = !description && options?.compute !== "description";
  const visited = new Set();
  const pseudo =
    options?.computedStyleSupportsPseudoElements ?? !!options?.getComputedStyle;
  function generated(el, side) {
    const value = css(el, options, side).content;
    if (!value || value.length < 2) return "";
    const quote = value[0];
    return (quote === '"' || quote === "'") && value.at(-1) === quote
      ? value.slice(1, -1)
      : "";
  }
  function inside(el, referenced, includeHidden) {
    let text = pseudo ? generated(el, "::before") + " " : "";
    const add = (node) => {
      if (node.nodeType === 3) {
        text += node.data;
        return;
      }
      if (node.nodeType !== 1 || visited.has(node)) return;
      const style = css(node, options);
      const separate = style.display && style.display !== "inline";
      const content = read(node, true, referenced, includeHidden, style);
      text += separate ? " " + content + " " : content;
    };
    const assigned = el.localName === "slot" && el.assignedNodes?.();
    if (assigned?.length) assigned.forEach(add);
    else
      for (let node = el.firstChild; node; node = node.nextSibling) add(node);
    if (el.hasAttribute("aria-owns")) references(el, "aria-owns").forEach(add);
    if (pseudo) text += " " + generated(el, "::after");
    return text;
  }
  function labels(targets) {
    return targets
      .map((node) => {
        const style = css(node, options);
        const hidden =
          excluded(node) || style.display === "none" || invisible(style);
        return read(node, true, true, hidden, style);
      })
      .join(" ");
  }
  function read(el, nested, referenced, includeHidden, style) {
    if (visited.has(el)) return "";
    if (!includeHidden && !options?.hidden) {
      if (excluded(el)) return "";
      style ??= css(el, options);
      if (style.display === "none" || invisible(style)) return "";
    }
    const role = getRole(el);
    if (!nested && unnamed.has(role)) return "";
    // Resolve references before marking the node visited so an explicitly
    // self-labelled control can contribute its own text once.
    if (useName && !referenced && el.hasAttribute("aria-labelledby")) {
      const targets = references(el, "aria-labelledby");
      if (targets.length) {
        const value = labels(targets);
        visited.add(el);
        return value;
      }
    }
    visited.add(el);
    if (nested) {
      const value = embedded(el, role);
      if (value !== undefined) return value;
    }
    const tag = el.localName;
    if (useName) {
      const label = el.getAttribute("aria-label");
      if (label?.trim()) return label;
    }
    if (role !== "none" && role !== "presentation") {
      if (tag === "img" || tag === "area") {
        const alt = el.getAttribute("alt");
        if (alt !== null) return alt;
      }
      if (tag === "input") {
        switch (el.type) {
          case "button":
          case "submit":
          case "reset":
            if (el.value) return el.value;
            if (el.type !== "button")
              return el.type === "submit" ? "Submit" : "Reset";
        }
      }
      if (tag === "svg" || tag === "fieldset" || tag === "table") {
        const caption = child(
          el,
          tag === "svg" ? "title" : tag === "table" ? "caption" : "legend",
        );
        // An SVG title supplies metadata even when the UA hides its drawing.
        if (caption)
          return tag === "svg"
            ? caption.textContent
            : read(caption, true, referenced, includeHidden);
      }
      const associated = el.labels;
      if (associated?.length)
        return Array.from(associated, (node) =>
          read(node, true, referenced, includeHidden),
        ).join(" ");
      if (tag === "input" && el.type === "image")
        return (
          el.getAttribute("alt") || el.getAttribute("title") || "Submit Query"
        );
    }
    if (
      nested ||
      tag === "caption" ||
      tag === "legend" ||
      namedByText.has(role)
    ) {
      const contents = inside(el, referenced, includeHidden).trim();
      if (contents) return contents;
    }
    return el.getAttribute("title") || "";
  }
  if (description) {
    const ids = references(root, "aria-describedby");
    const value = ids.length ? plain(labels(ids)) : "";
    return (
      value ||
      root.getAttribute("aria-description") ||
      root.getAttribute("title") ||
      ""
    );
  }
  return plain(read(root, false, false, !useName));
}
function computeAccessibleName(root, options) {
  return walk(root, options, false);
}
function computeAccessibleDescription(root, options) {
  return walk(root, options, true);
}
exports.getRole = getRole;
exports.isDisabled = isDisabled;
exports.isInaccessible = isInaccessible;
exports.isSubtreeInaccessible = isSubtreeInaccessible;
exports.computeAccessibleName = computeAccessibleName;
exports.computeAccessibleDescription = computeAccessibleDescription;
