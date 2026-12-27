"use strict";
const { candidate, load } = require("./callers.cjs");
const { fixture, confirmations } = require("./inquirer.cjs");
const core = candidate("vinquirer-core");
const question = load(fixture.resolve("@inquirer/confirm"), {
  "@inquirer/core": core,
}).default;
confirmations({}, { alternate: question })
  .then((cases) => console.log({ cases }))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
