import j = require("vjscodeshift");
import { applyTransform } from "vjscodeshift/dist/testUtils.js";
const q: j.Query = j.withParser("babel");
const result = q(q.identifier("name"));
result.at(-1).replaceWith(j.identifier("next"));
applyTransform(
  ({ source }, { j }) => String(j(source).toSource()),
  { parser: "tsx" },
  { source: "" },
);
// @ts-expect-error string isn't a supplied syntax checker
result.find("Something");
