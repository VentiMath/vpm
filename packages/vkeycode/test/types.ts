import keycode = require("vkeycode");
const name: string | undefined = keycode({ which: 27, key: "Escape" });
const code: number | undefined = keycode("esc");
const enter: boolean = keycode.isEventKey({ keyCode: 13 }, "return");
// @ts-expect-error The public tables cannot be rewritten.
keycode.codes.esc = 0;
