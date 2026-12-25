import ansi = require("vinquirer-ansi");
const redraw: string =
  ansi.cursorTo(0) + ansi.eraseLines(1) + ansi.cursorDown();
void redraw;
// @ts-expect-error column and row are numbers
ansi.cursorTo(1, "2");
