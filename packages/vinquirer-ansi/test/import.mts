import {
  cursorUp,
  cursorDown,
  cursorTo,
  cursorShow,
  cursorHide,
  cursorLeft,
  eraseLines,
} from "vinquirer-ansi";
const frame: string =
  cursorHide +
  cursorUp() +
  cursorTo(9, 0) +
  cursorDown(2) +
  eraseLines(1) +
  cursorLeft +
  cursorShow;
void frame;
// @ts-expect-error a column is required
cursorTo();
// @ts-expect-error counts are numeric
eraseLines("3");
