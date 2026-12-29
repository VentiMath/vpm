import copy = require("vshallow-clone");
const cb = (a: number) => String(a);
const record = copy({ plugins: [cb], ignore: [/parser/] });
const text: string = record.plugins[0](4);
const flag: boolean = record.ignore[0].global;
// @ts-expect-error The original callback takes a number.
record.plugins[0]("four");
// @ts-expect-error A source is required.
copy();
