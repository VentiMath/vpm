"use strict";
// Export data through the public grammar API only. Validator functions,
// builder implementations and upstream TypeScript sources never enter the table.
const t = require("@babel/types"),
  fs = require("node:fs"),
  path = require("node:path");
function rule(v) {
  if (!v) return null;
  if (v.type) return v.type;
  if (v.oneOfNodeTypes) return ["node", ...v.oneOfNodeTypes];
  if (v.oneOfNodeOrValueTypes) return ["either", ...v.oneOfNodeOrValueTypes];
  if (v.oneOf) return ["enum", ...v.oneOf];
  if (v.each) return ["list", rule(v.each)];
  if (v.chainOf) return ["all", ...v.chainOf.map(rule).filter(Boolean)];
  if (v.shapeOf) return ["record", fields(v.shapeOf)];
  if (Object.keys(v).length) throw Error("New field constraint");
  return null; // context-sensitive checks live in the runtime
}
function fields(def) {
  return Object.fromEntries(
    Object.entries(def).map(([key, v]) => [
      key,
      [v.default ?? null, !!v.optional, rule(v.validate)],
    ]),
  );
}
function emit() {
  const constants = {};
  for (const key of Object.keys(t)) {
    if (
      !/^[A-Z_]+$/.test(key) ||
      key.endsWith("_TYPES") ||
      [
        "NODE_FIELDS",
        "NODE_PARENT_VALIDATIONS",
        "NODE_UNION_SHAPES__PRIVATE",
        "VISITOR_KEYS",
        "ALIAS_KEYS",
        "BUILDER_KEYS",
        "FLIPPED_ALIAS_KEYS",
      ].includes(key)
    )
      continue;
    if (typeof t[key] !== "symbol") constants[key] = t[key];
  }
  const syntax = {};
  for (const tag of Object.keys(t.VISITOR_KEYS))
    syntax[tag] = [
      t.VISITOR_KEYS[tag],
      t.BUILDER_KEYS[tag],
      t.ALIAS_KEYS[tag],
      fields(t.NODE_FIELDS[tag]),
    ];
  const data = { constants, bindings: t.getBindingIdentifiers.keys, syntax };
  const result = JSON.stringify(data, (_, x) => {
    if (typeof x === "function") throw Error("Non-data field");
    return x;
  });
  return result.replace(/,"(\w+)":\[\[/g, ',\n"$1":[[') + "\n";
}
module.exports = emit;
if (require.main === module)
  fs.writeFileSync(
    path.resolve(__dirname, "../../packages/vbabel-types/schema.json"),
    emit(),
  );
