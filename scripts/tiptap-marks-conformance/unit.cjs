"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { tag, title, pkg } = require("./host.cjs");
module.exports = function checks(name, raw, esm) {
  const label = title(name),
    mark = raw[label],
    htmlTag = tag(name);
  const style = htmlTag === "sub" ? "sub" : "super";
  test(name + " exposes the same mark by default and by name", async () => {
    assert.equal(mark.name, name);
    assert.equal(raw.default, mark);
    const imported = await esm();
    assert.equal(imported.default, imported[label]);
    assert.equal(imported.default.name, name);
  });
  test(name + " parses semantic tags and only its exact alignment", () => {
    const [element, css] = mark.config.parseHTML.call(mark);
    assert.equal(element.tag, htmlTag);
    assert.equal(css.style, "vertical-align");
    for (const value of [
      style,
      "sub",
      "super",
      "text-bottom",
      "normal",
      "sup",
      "superior",
      "3px",
      name,
      "",
      "initial",
    ]) {
      assert.equal(css.getAttrs(value), value === style ? null : false);
    }
  });
  test(
    name + " merges extension and runtime attributes without leaking options",
    () => {
      const attrs = Object.freeze({ class: "variable", "data-id": "base" });
      const configured = mark.configure({ HTMLAttributes: attrs });
      const extra = Object.freeze({
        class: "variable index",
        "data-id": "token",
      });
      assert.deepEqual(
        mark.config.renderHTML.call(configured, { HTMLAttributes: extra }),
        [htmlTag, { class: "variable index", "data-id": "token" }, 0],
      );
      assert.deepEqual(mark.options.HTMLAttributes, {});
      assert.deepEqual(
        mark.config.renderHTML.call(mark, { HTMLAttributes: {} }),
        [htmlTag, {}, 0],
      );
    },
  );
  test(
    name + " delegates to the current schema name and propagates refusals",
    () => {
      const renamed = mark.extend({ name: "alternate" });
      const actions = mark.config.addCommands.call(renamed);
      for (const action of ["set", "toggle", "unset"]) {
        for (const result of [true, false]) {
          let calls = 0;
          const commands = {
            [action + "Mark"](actual) {
              assert.equal(actual, "alternate");
              calls++;
              return result;
            },
          };
          assert.equal(actions[action + label]()({ commands }), result);
          assert.equal(calls, 1);
        }
      }
    },
  );
  test(
    name + " dispatches its own keyboard command on the current editor",
    () => {
      let count = 0;
      const api = {
        editor: {
          commands: {
            ["toggle" + label]() {
              count++;
              return false;
            },
          },
        },
      };
      const bindings = mark.config.addKeyboardShortcuts.call(api);
      assert.deepEqual(Object.keys(bindings), [
        htmlTag === "sub" ? "Mod-," : "Mod-.",
      ]);
      assert.equal(Object.values(bindings)[0](), false);
      assert.equal(count, 1);
    },
  );
};
