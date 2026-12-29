"use strict";
const assert = require("node:assert/strict");
module.exports = function trees(load) {
  const { parseSync } = load("rolldown/utils");
  const { attachScopes, extractAssignedNames } = load("@rollup/pluginutils");
  const lines = ['import type {Pattern} from "estree"'];
  for (const [binding, names] of [
    ["{color:stroke='currentColor',...rest}", ["stroke", "rest"]],
    ["[item,,...more]", ["item", "more"]],
    ["{attrs:{width:w,height},svg:[first]}", ["w", "height", "first"]],
    ["{[key]:alias}", ["alias"]],
    ["image", ["image"]],
  ]) {
    const { program, errors } = parseSync(
      "icon.js",
      "const " + binding + "=props;",
    );
    assert.deepEqual(errors, []);
    const node = program.body[0].declarations[0].id;
    assert.deepEqual(extractAssignedNames(node), names);
    // Retain the full tree including parser-specific offsets. Generic
    // constraints allow those extra fields without widening literal tags.
    lines.push("verify(" + JSON.stringify(node) + ")");
    const scope = attachScopes(program);
    assert.deepEqual(Object.keys(scope.declarations), names);
  }
  return (
    'function verify<const T extends import("estree").Pattern>(node:T) {}\n' +
    lines.join("\n")
  );
};
