import indent = require("vindent-string");
const settings: indent.Options = { includeEmptyLines: true };
const output: string = indent("x", 2, settings);
// @ts-expect-error count must be a number
indent("x", "two");
