"use strict";
const { rebind } = require("../native-run-conformance/fixture.cjs");
const host = require("./host.cjs");
const { stack, candidate } = require("./features-host.cjs");
const actual = stack(candidate("vbabel-helper-create-class-features-plugin"));
console.log(
  require("./class-cases.cjs").compare(actual),
  "class and TypeScript comparisons passed",
);
// Reuse the operation corpus with both real plugins connected to our factory.
for (const suite of ["members", "supers"]) {
  rebind(require.resolve("./" + suite + ".cjs"), {
    "./host.cjs": {
      ...host,
      plugins(selected) {
        return selected ? actual.plugins : host.plugins();
      },
    },
  });
}
require("./class-cases.cjs").differences(actual);
