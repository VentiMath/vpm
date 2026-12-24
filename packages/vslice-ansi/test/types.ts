import clip = require("vslice-ansi");
const label: string = clip("sync", 0);
void label;
// @ts-expect-error missing start column
clip("x");
