import { wrapAnsi, type Options } from "vfast-wrap-ansi";
const settings: Options = { hard: true, trim: false };
const lines: string[] = wrapAnsi("  Select", 6, settings).split("\n");
// @ts-expect-error only boolean flags
wrapAnsi("text", 4, { trim: 1 });
