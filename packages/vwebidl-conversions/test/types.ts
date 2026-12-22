import c = require("vwebidl-conversions");
const byte: number = c.octet(302, { clamp: true });
const text: string = c.DOMString(null, {
  globals: { TypeError, String, Number },
  treatNullAsEmptyString: true,
});
const x: 42 = c.any(42 as const);
// @ts-expect-error not a string option
c.DOMString("4", { clamp: true });
