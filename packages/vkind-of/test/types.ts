import kindOf = require("vkind-of");
declare const option: unknown;
const result: kindOf.Kind = kindOf(option);
const bufferType: kindOf.Kind = "uint8clampedarray";
// @ts-expect-error The label of a regular expression is regexp.
const wrong: kindOf.Kind = "regex";
// @ts-expect-error The value argument is required.
kindOf();
