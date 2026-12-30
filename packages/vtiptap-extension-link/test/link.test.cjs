"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  Link,
  default: entry,
  isAllowedUri,
  pasteRegex,
} = require("vtiptap-extension-link");
function finder(settings) {
  const options = Link.configure(settings).options;
  return Link.config.addPasteRules.call({ options, type: { name: "link" } })[0]
    .find;
}
test("the popover can check an empty URL without permitting script or data links", () => {
  assert.equal(entry, Link);
  const options = Link.options;
  const hook = Link.config.parseHTML.call(Link)[0];
  const command = Link.config.addCommands.call(Link);
  const attr = Link.config.addAttributes.call(Link).href;
  assert.ok(isAllowedUri(""));
  for (const href of [
    "javascript:1",
    "java\tscript:1",
    " \njAvAscRIpt:1",
    "\u200bdata:text/plain,hi",
    "vbscript:1",
    "file:/tmp/a",
    "x:1",
  ]) {
    assert.equal(isAllowedUri(href), false);
    const node = { getAttribute: () => href };
    assert.equal(hook.getAttrs(node), false);
    assert.equal(attr.parseHTML(node), null);
    assert.equal(command.setLink({ href })({}), false);
    assert.equal(command.toggleLink({ href })({}), false);
    assert.equal(
      Link.config.renderHTML.call({ options }, { HTMLAttributes: { href } })[1]
        .href,
      "",
    );
  }
  for (const href of [
    "#id",
    "/docs?a=1:2",
    "../part:2",
    "https://ventimath.org",
    "mailto:help@example.org",
    "tel:911",
  ]) {
    assert.ok(isAllowedUri(href));
    assert.equal(hook.getAttrs({ getAttribute: () => href }), null);
  }
});
test("scheme lists are per-editor and cannot override blocked schemes", () => {
  assert.equal(isAllowedUri("notes:chapter", [{ scheme: "notes" }]), true);
  assert.equal(isAllowedUri("notes:chapter"), false);
  assert.equal(isAllowedUri("java\nscript:1", ["javascript"]), false);
  const filtered = finder({
    isAllowedUri: (v, ctx) =>
      ctx.defaultValidate(v) && v.startsWith("https://"),
  });
  const input = "http://example.com https://example.org";
  assert.deepEqual(
    filtered(input).map((h) => h.data.href),
    ["https://example.org"],
  );
  assert.equal(finder({})(input).length, 2);
});
test("URL ranges keep parenthesis pairs, ignore surrounding punctuation and count UTF-16 positions", () => {
  const scan = finder({ defaultProtocol: "https" });
  const input =
    "📖 (https://example.org/A_(B)), www.example.com; ask help@example.org.";
  const out = scan(input);
  assert.deepEqual(
    out.map((x) => x.data.href),
    [
      "https://example.org/A_(B)",
      "https://www.example.com",
      "mailto:help@example.org",
    ],
  );
  for (const hit of out)
    assert.equal(input.slice(hit.index, hit.index + hit.text.length), hit.text);
  assert.equal(out[0].index, 4);
  assert.deepEqual(
    scan("4.02 x.y no.linked 1.2.3 ../a.js javascript:alert(0)"),
    [],
  );
  assert.equal(scan("x".repeat(20000) + ".com").length, 0);
  assert.ok(pasteRegex instanceof RegExp);
});
test("disabling click and automatic linking leaves paste-over-selection independent", () => {
  const opts = Link.configure({ openOnClick: false, autolink: false });
  const calls = [];
  const [p] = Link.config.addProseMirrorPlugins.call({
    options: opts.options,
    editor: {
      commands: {
        setLink: (a) => {
          calls.push(a);
          return true;
        },
      },
    },
  });
  assert.equal(p.props.handleClick, undefined);
  assert.equal(p.spec.appendTransaction, undefined);
  const view = { state: { selection: { empty: false } } };
  const slice = (text) => ({
    content: { childCount: 1, size: text.length, textBetween: () => text },
  });
  assert.equal(p.props.handlePaste(view, {}, slice("not a URL")), false);
  assert.equal(p.props.handlePaste(view, {}, slice("example.org")), true);
  assert.deepEqual(calls, [{ href: "http://example.org" }]);
  view.state.selection.empty = true;
  assert.equal(
    p.props.handlePaste(view, {}, slice("https://example.org")),
    false,
  );
});
test("a stricter auto-link hook is also honored for pasted addresses", () => {
  const scan = finder({ shouldAutoLink: (url) => !url.startsWith("mailto:") });
  assert.deepEqual(
    scan("person@example.org example.org").map((row) => row.text),
    ["example.org"],
  );
});
