import indent, { type Options } from "vindent-string";
const settings: Options = { indent: "> " };
const value: string = indent("x", 3, settings);
// @ts-expect-error no numeric flags
indent("x", 3, { includeEmptyLines: 1 });
