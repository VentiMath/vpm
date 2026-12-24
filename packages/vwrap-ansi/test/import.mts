import wrap, { type Options } from "vwrap-ansi";
const options: Options = { trim: false, hard: true };
const message: string = wrap("prompt", 4, options);
void message;
// @ts-expect-error hard takes a boolean
wrap("abc", 4, { hard: 1 });
