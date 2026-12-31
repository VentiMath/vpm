"use strict";
const Lexer = require("./blocks.cjs");
const { escape } = require("./inline.cjs");
function target(href) {
  try {
    return encodeURI(href).replace(/%25/g, "%");
  } catch {
    return escape(href);
  }
}
function renderInline(tokens) {
  let html = "";
  for (const node of tokens) {
    switch (node.type) {
      case "text":
        html += escape(node.text);
        break;
      case "html":
        html += node.text;
        break;
      case "br":
        html += "<br>";
        break;
      case "codespan":
        html += "<code>" + escape(node.text, true) + "</code>";
        break;
      case "image":
      case "link": {
        const title = node.title ? ' title="' + escape(node.title) + '"' : "";
        const url = target(node.href);
        html +=
          node.type === "image"
            ? '<img src="' +
              url +
              '" alt="' +
              escape(node.text) +
              '"' +
              title +
              ">"
            : '<a href="' +
              url +
              '"' +
              title +
              ">" +
              (node.tokens ? renderInline(node.tokens) : escape(node.text)) +
              "</a>";
        break;
      }
      case "strong":
      case "em":
      case "del":
        html +=
          "<" +
          node.type +
          ">" +
          renderInline(node.tokens) +
          "</" +
          node.type +
          ">";
        break;
    }
  }
  return html;
}
class Renderer {
  heading(text, level, raw, slug) {
    return (
      "<h" + level + ' id="' + slug(raw) + '">' + text + "</h" + level + ">\n"
    );
  }
}
function headingId(text, taken) {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/<[^>]*>|&\w+;|[^\p{L}\p{M}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
  let n = taken.get(base) ?? 0;
  let next = base;
  while (taken.has(next)) next = base + "-" + ++n;
  taken.set(base, n);
  taken.set(next, 0);
  return next;
}
function codeBlock(block, options) {
  const language = block.lang?.split(/\s+/, 1)[0] || "";
  const highlighted = options.highlight?.(block.text, language);
  if (highlighted != null && typeof highlighted !== "string")
    throw new TypeError("Expected synchronous highlighting");
  const content =
    highlighted == null || highlighted === block.text
      ? escape(block.text, true)
      : highlighted;
  const attr = language
    ? ' class="language-' + escape(language, true) + '"'
    : "";
  return (
    "<pre><code" + attr + ">" + content.replace(/\n$/, "") + "\n</code></pre>\n"
  );
}
function table({ header, align, rows }) {
  function row(cells, tag) {
    let html = "<tr>\n";
    for (let i = 0; i < cells.length; i++) {
      const attr = align[i] ? ' align="' + align[i] + '"' : "";
      html +=
        "<" +
        tag +
        attr +
        ">" +
        renderInline(cells[i].tokens) +
        "</" +
        tag +
        ">\n";
    }
    return html + "</tr>\n";
  }
  const body = rows.length
    ? "<tbody>" + rows.map((r) => row(r, "td")).join("") + "</tbody>"
    : "";
  return (
    "<table>\n<thead>\n" +
    row(header, "th") +
    "</thead>\n" +
    body +
    "</table>\n"
  );
}
function render(nodes, options) {
  const taken = new Map();
  const slug = (raw) => headingId(raw, taken);
  const renderer = options.renderer ?? new Renderer();
  function blocks(items, tight = false) {
    let html = "";
    for (const b of items) {
      switch (b.type) {
        case "paragraph": {
          const text = renderInline(b.tokens);
          html += tight ? text : "<p>" + text + "</p>\n";
          break;
        }
        case "heading": {
          const text = renderInline(b.tokens);
          html += renderer.heading(
            text,
            b.depth,
            text.replace(/<[^>]+>/g, ""),
            slug,
          );
          break;
        }
        case "table":
          html += table(b);
          break;
        case "code":
          html += codeBlock(b, options);
          break;
        case "html":
          html += b.text;
          break;
        case "hr":
          html += "<hr>\n";
          break;
        case "blockquote":
          html += "<blockquote>\n" + blocks(b.tokens) + "</blockquote>\n";
          break;
        case "list": {
          const tag = b.ordered ? "ol" : "ul";
          html +=
            "<" +
            tag +
            (b.ordered && b.start !== 1 ? ' start="' + b.start + '"' : "") +
            ">\n";
          for (const item of b.items) {
            const box = item.task
              ? "<input " +
                (item.checked ? 'checked="" ' : "") +
                'disabled="" type="checkbox"> '
              : "";
            const body = blocks(item.tokens, !b.loose);
            html +=
              "<li>" +
              (box && body.startsWith("<p>")
                ? "<p>" + box + (b.loose ? "\n" : "") + body.slice(3)
                : box + body) +
              "</li>\n";
          }
          html += "</" + tag + ">\n";
          break;
        }
        default:
          throw new TypeError("Unexpected block token");
      }
    }
    return html;
  }
  return blocks(nodes);
}
let defaults = { gfm: true, breaks: false };
const supported = new Set([
  "gfm",
  "breaks",
  "renderer",
  "highlight",
  "pedantic",
  "smartypants",
  "sanitize",
  "async",
]);
function options(overrides) {
  if (!overrides) return defaults;
  for (const key of Object.keys(overrides)) {
    if (
      !supported.has(key) ||
      (["async", "sanitize", "pedantic", "smartypants"].includes(key) &&
        overrides[key])
    )
      throw new TypeError("Unsupported Markdown option " + key);
  }
  return { ...defaults, ...overrides };
}
function setOptions(patch) {
  defaults = options(patch);
  return marked;
}
function marked(src, overrides) {
  if (typeof src !== "string")
    throw new TypeError("Expected a Markdown string");
  const config = options(overrides);
  const lexer = new Lexer(config);
  return render(lexer.lex(src), config);
}
Object.assign(marked, { marked, parse: marked, setOptions, Lexer, Renderer });
module.exports = { marked, parse: marked, setOptions, Lexer, Renderer };
