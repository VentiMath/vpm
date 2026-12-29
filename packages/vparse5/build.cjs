"use strict";
const { HTML, SVG, MATH, empty, words, raw, adapter } = require("./tree.cjs");
const { reader, lower } = require("./read.cjs");
const pLimit = words("table td th button"),
  lists = words("ul ol menu"),
  defs = words("dd dt"),
  dl = words("dl");
const split = words(
  "address article aside blockquote center details dialog dir div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li listing main menu nav ol p pre search section summary table ul dd dt",
);
const heading = words("h1 h2 h3 h4 h5 h6");
const meta = words(
  "base basefont bgsound link meta noframes noscript script style template title",
);
const formatting = words(
  "a b big code em font i nobr s small strike strong tt u",
);
const tableParent = words("table tbody thead tfoot tr");
const tableTags = words("caption col colgroup tbody tfoot thead tr td th");
const rowGroups = words("tbody tfoot thead");
const cells = words("td th");
const svgCase = new Map(
  "altGlyph altGlyphDef altGlyphItem animateColor animateMotion animateTransform clipPath feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence foreignObject glyphRef linearGradient radialGradient textPath"
    .split(" ")
    .map((x) => [lower(x), x]),
);
const attrsCase = new Map(
  "attributeName attributeType baseFrequency baseProfile calcMode clipPathUnits diffuseConstant edgeMode filterUnits glyphRef gradientTransform gradientUnits kernelMatrix kernelUnitLength keyPoints keySplines keyTimes lengthAdjust limitingConeAngle markerHeight markerUnits markerWidth maskContentUnits maskUnits numOctaves pathLength patternContentUnits patternTransform patternUnits pointsAtX pointsAtY pointsAtZ preserveAlpha preserveAspectRatio primitiveUnits refX refY repeatCount repeatDur requiredExtensions requiredFeatures specularConstant specularExponent spreadMethod startOffset stdDeviation stitchTiles surfaceScale systemLanguage tableValues targetX targetY textLength viewBox viewTarget xChannelSelector yChannelSelector zoomAndPan"
    .split(" ")
    .map((x) => [lower(x), x]),
);
const foreignSpace = {
  xlink: "http://www.w3.org/1999/xlink",
  xml: "http://www.w3.org/XML/1998/namespace",
  xmlns: "http://www.w3.org/2000/xmlns/",
};
function attr({ name, value }, ns) {
  if (ns !== HTML) {
    if (name === "xmlns")
      return { name, value, prefix: "", namespace: foreignSpace.xmlns };
    if (
      /^(?:xml:(?:base|lang|space)|xmlns:xlink|xlink:(?:actuate|arcrole|href|role|show|title|type))$/.test(
        name,
      )
    ) {
      const [prefix, key] = name.split(":");
      return { name: key, value, prefix, namespace: foreignSpace[prefix] };
    }
    if (ns === SVG) name = attrsCase.get(name) ?? name;
    if (ns === MATH && name === "definitionurl") name = "definitionURL";
  }
  return { name, value };
}
function contentNamespace(ns, tag, attrs) {
  if (ns === SVG && ["foreignobject", "desc", "title"].includes(tag))
    return HTML;
  if (
    ns === MATH &&
    (["mi", "mo", "mn", "ms", "mtext"].includes(tag) ||
      (tag === "annotation-xml" &&
        attrs.some(
          (a) =>
            a.name === "encoding" &&
            /^(text\/html|application\/xhtml\+xml)$/i.test(a.value),
        )))
  )
    return HTML;
  return ns;
}
function positions(input) {
  const starts = [0];
  for (const m of input.matchAll(/\r\n?|\n/g))
    starts.push(m.index + m[0].length);
  function locate(offset) {
    let lo = 0,
      hi = starts.length;
    while (hi > lo + 1) {
      const i = (lo + hi) >> 1;
      if (starts[i] <= offset) lo = i;
      else hi = i;
    }
    return [lo + 1, offset - starts[lo] + 1];
  }
  return (startOffset, endOffset) => {
    const [startLine, startCol] = locate(startOffset),
      [endLine, endCol] = locate(endOffset);
    return { startOffset, endOffset, startLine, startCol, endLine, endCol };
  };
}
function build(input, options = {}, fragment = false, context = null) {
  if (typeof input !== "string") throw new TypeError("Expected HTML text");
  const a = options.treeAdapter ?? adapter,
    script = options.scriptingEnabled !== false;
  const read = reader(input),
    loc = options.sourceCodeLocationInfo ? positions(input) : null;
  const result = fragment ? a.createDocumentFragment() : a.createDocument();
  const contextName = context ? lower(a.getTagName(context)) : "";
  const space = context ? a.getNamespaceURI(context) : HTML;
  const stack = [
    {
      tag: contextName,
      ns: space,
      childNS: context
        ? contentNamespace(space, contextName, a.getAttrList(context))
        : HTML,
      container: result,
    },
  ];
  const top = () => stack[stack.length - 1];
  let cursor = 0,
    phase = fragment ? "content" : "before",
    sawDoctype = false,
    dropLine = false;
  // Record push/pop for adapters that run custom element or script hooks.
  function pop(token) {
    const frame = stack.pop();
    if (loc && frame.range) {
      Object.assign(
        frame.range,
        loc(frame.range.startOffset, token ? token.end : cursor),
      );
      if (token) frame.range.endTag = loc(token.start, token.end);
    }
    a.onItemPop?.(frame.el, top().el);
    return frame;
  }
  function close(i, token) {
    if (i < 1) return;
    while (stack.length > i + 1) pop();
    pop(token);
  }
  function find(names, barriers) {
    for (let i = stack.length - 1; i > 0; i--) {
      const tag = stack[i].tag;
      if (typeof names === "string" ? names === tag : names.has(tag)) return i;
      if (tag === "template" || barriers?.has(tag)) break;
    }
    return -1;
  }
  function place(foster) {
    if (foster && tableParent.has(top().tag)) {
      const i = find("table");
      if (i > 0) return [stack[i - 1].container, stack[i].el];
    }
    return [top().container, null];
  }
  function insert(node, foster = false) {
    const [parent, before] = place(foster);
    if (before) a.insertBefore(parent, node, before);
    else a.appendChild(parent, node);
  }
  function add(tag, ns = HTML, token = null, foster = false) {
    const attrs = token?.attrs.map((x) => attr(x, ns)) ?? [];
    const el = a.createElement(
      ns === SVG ? (svgCase.get(tag) ?? tag) : tag,
      ns,
      attrs,
    );
    let container = el;
    if (tag === "template" && ns === HTML) {
      container = a.createDocumentFragment();
      a.setTemplateContent(el, container);
    }
    insert(el, foster);
    let range = null;
    if (loc) {
      if (token) {
        range = loc(token.start, token.end);
        if (attrs.length) {
          range.attrs = Object.create(null);
          for (const x of token.attrs) range.attrs[x.name] = loc(x.from, x.to);
        }
        range.startTag = { ...range };
      }
      a.setNodeSourceCodeLocation(el, range);
    }
    if (ns === HTML ? empty.has(tag) : token?.slash) return;
    if (stack.length > 2048)
      throw new RangeError("HTML nesting limit exceeded");
    stack.push({
      tag,
      ns,
      childNS: contentNamespace(ns, tag, attrs),
      el,
      container,
      attrs,
      range,
    });
    a.onItemPush?.(el);
  }
  // Formatting that crossed an implied close can be reconstructed when
  // content resumes. An intervening end tag cancels it without an empty node.
  let pending = [],
    afterBody = null;
  function reconstruct() {
    if (!pending.length) return;
    for (const frame of pending)
      add(frame.tag, HTML, { attrs: frame.attrs, start: cursor, end: cursor });
    pending = [];
  }
  function remember(i) {
    if (i > 0 && stack.length > i + 1)
      pending = stack
        .slice(i + 1)
        .filter((x) => formatting.has(x.tag) && x.ns === HTML)
        .concat(pending);
  }
  function text(s, t) {
    if (!s) return;
    reconstruct();
    const [parent, ref] = place(!/^[\t\n\f ]*$/.test(s));
    if (ref) a.insertTextBefore(parent, s, ref);
    else a.insertText(parent, s);
    if (loc) {
      const children = a.getChildNodes(parent);
      const last =
        children[ref ? children.indexOf(ref) - 1 : children.length - 1];
      if (last && a.isTextNode(last))
        a.setNodeSourceCodeLocation(
          last,
          loc(a.getNodeSourceCodeLocation(last)?.startOffset ?? t.start, t.end),
        );
    }
  }
  // Only create the document shells when needed. Comments may precede html
  // and whitespace belongs to the section that is open when it occurs.
  function documentToken(t) {
    const open = t.kind === "start" ? t.tag : null;
    if (phase === "before") {
      if (!sawDoctype) a.setDocumentMode(result, "quirks");
      add("html", HTML, open === "html" ? t : null);
      phase = "root";
      if (open === "html") return true;
    }
    if (open === "html") {
      a.adoptAttributes(
        stack[1].el,
        t.attrs.map((x) => attr(x, HTML)),
      );
      return true;
    }
    if (phase === "root") {
      add("head", HTML, open === "head" ? t : null);
      phase = "head";
      if (open === "head") return true;
    }
    if (phase === "head") {
      if (top().tag !== "head" || meta.has(open)) return false;
      if (open === "head") return true;
      const ended = t.kind === "end" && t.tag === "head";
      pop(ended ? t : null);
      phase = "afterHead";
      if (ended) return true;
    }
    if (phase === "afterHead") {
      if (meta.has(open) && open !== "noscript") {
        const head = a
          .getChildNodes(stack[1].container)
          .find((x) => a.isElementNode(x) && a.getTagName(x) === "head");
        if (head) {
          stack.push({
            tag: "head",
            el: head,
            container: head,
            ns: HTML,
            childNS: HTML,
            temporary: true,
          });
          add(open, HTML, t);
          return true;
        }
      }
      add("body", HTML, open === "body" ? t : null);
      phase = "content";
      if (open === "body") return true;
    }
    return false;
  }
  function start(t) {
    let { tag } = t;
    if (tag === "html" || tag === "head" || tag === "body") {
      if (!fragment && tag === "body" && stack[2]?.tag === "body")
        a.adoptAttributes(
          stack[2].el,
          t.attrs.map((x) => attr(x, HTML)),
        );
      return;
    }
    if (tag === "image") tag = "img";
    if (split.has(tag)) {
      const paragraph = find("p", pLimit);
      remember(paragraph);
      close(paragraph);
    } else if (!tableTags.has(tag)) reconstruct();
    if (tag === "li") close(find(tag, lists));
    if (defs.has(tag)) close(find(defs, dl));
    if (heading.has(tag) && heading.has(top().tag)) pop();
    if (tag === "a" || tag === "button") close(find(tag));
    if (tag === "form" && find("form") > 0) return;
    if (
      (tag === "option" || tag === "optgroup") &&
      top().tag === "option" &&
      stack.length > 1
    )
      pop();
    if (tag === "optgroup" && top().tag === "optgroup" && stack.length > 1)
      pop();
    if (top().tag === "colgroup" && tag !== "col" && stack.length > 1) pop();
    if (tableTags.has(tag)) {
      const table = find("table");
      if (table < 0 && !fragment && find("template") < 0) return;
      if (
        cells.has(tag) ||
        tag === "tr" ||
        rowGroups.has(tag) ||
        tag === "caption" ||
        tag === "colgroup"
      ) {
        const cell = find(cells);
        if (cell > table) close(cell);
        if (!cells.has(tag)) {
          const row = find("tr");
          if (row > table) close(row);
          if (tag !== "tr") {
            const group = find(rowGroups);
            if (group > table) close(group);
          }
        }
      }
      if (tag === "col" && top().tag === "table") add("colgroup");
      if ((tag === "tr" || cells.has(tag)) && top().tag === "table")
        add("tbody");
      if (cells.has(tag) && rowGroups.has(top().tag)) add("tr");
    }
    if (
      (top().tag === "select" ||
        top().tag === "option" ||
        top().tag === "optgroup") &&
      !["option", "optgroup", "hr", "script", "template"].includes(tag)
    )
      return;
    const ns = tag === "svg" ? SVG : tag === "math" ? MATH : HTML;
    add(tag, ns, t, !tableTags.has(tag) && !meta.has(tag) && tag !== "table");
    dropLine = tag === "pre" || tag === "listing" || tag === "textarea";
  }
  function end(t) {
    const name = t.tag;
    if (name === "html" || name === "body" || name === "head") {
      if (!fragment && phase === "content" && name !== "head")
        afterBody = name === "html" ? result : stack[1].el;
      return;
    }
    if (pending.length && formatting.has(name)) {
      const old = pending.findLastIndex((f) => f.tag === name);
      if (old >= 0) {
        pending.splice(old, 1);
        return;
      }
    }
    if (name === "br") {
      add("br", HTML, t);
      return;
    }
    const i = find(heading.has(name) ? heading : name);
    if (i < 0) {
      if (name === "p") {
        add("p");
        pop(t);
      }
      return;
    }
    if (formatting.has(name) || name === "p") remember(i);
    close(i, t);
  }
  for (;;) {
    while (top().temporary) stack.pop();
    const frame = top();
    const tag = frame.tag;
    const rawTag =
      frame.ns === HTML &&
      (raw(tag, script) || tag === "title" || tag === "textarea")
        ? tag
        : null;
    const t = read(rawTag, frame.childNS !== HTML);
    if (!t) break;
    cursor = t.start;
    if (dropLine) {
      if (t.kind === "text" && t.data.startsWith("\n")) {
        t.data = t.data.slice(1);
        t.start++;
      }
      dropLine = false;
    }
    if (t.kind === "skip") continue;
    if (t.kind === "comment") {
      const c = a.createCommentNode(t.data);
      if (afterBody) a.appendChild(afterBody, c);
      else insert(c);
      if (loc) a.setNodeSourceCodeLocation(c, loc(t.start, t.end));
      continue;
    }
    if (t.kind === "doctype") {
      if (phase === "before" && !sawDoctype) {
        const { name, publicId, systemId } = t.data;
        a.setDocumentType(result, name, publicId, systemId);
        a.setDocumentMode(result, name === "html" ? "no-quirks" : "quirks");
        sawDoctype = true;
        if (loc)
          a.setNodeSourceCodeLocation(
            a.getChildNodes(result).at(-1),
            loc(t.start, t.end),
          );
      }
      continue;
    }
    if (
      afterBody &&
      (t.kind === "start" || (t.kind === "text" && t.data.trim()))
    )
      afterBody = null;
    if (phase !== "content") {
      if (t.kind === "text" && (phase !== "head" || tag === "head")) {
        const white = t.data.match(/^[\t\n\f ]+/)?.[0];
        if (white) {
          if (phase === "head" || phase === "afterHead") text(white, t);
          t.data = t.data.slice(white.length);
          if (!t.data) continue;
        }
      }
      if (documentToken(t)) continue;
    }
    if (t.kind === "text") {
      text(t.data, t);
      continue;
    }
    if (t.kind === "end") {
      end(t);
      continue;
    }
    if (top().childNS !== HTML) add(t.tag, top().childNS, t);
    else start(t);
  }
  cursor = input.length;
  if (phase !== "content") {
    while (stack.length > 1 && top().tag !== "head" && top().tag !== "html")
      pop();
    if (top().temporary) stack.pop();
    documentToken({ kind: "eof" });
  }
  while (stack.length > 1) pop();
  return result;
}
module.exports = build;
