import redent = require("vredent");
const options: redent.Options = { indent: "   ", includeEmptyLines: false };
const result: string = redent("  a", 1, options);
// @ts-expect-error expose the typed indent-string options
redent("a", 1, { indent: 2 });
