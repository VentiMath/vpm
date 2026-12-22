import write = require("vw3c-xmlserializer");
const s: string = write({ nodeType: 11 });
// @ts-expect-error strictness is boolean
write({ nodeType: 9 }, { requireWellFormed: 1 });
