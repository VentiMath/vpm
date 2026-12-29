import parser = require("vbabel-parser");
const file: parser.File = parser.parse("const id = 1;", {
  sourceType: "module",
});
const pos: number = file.program.body[0].loc.start.column;
// @ts-expect-error AST children require source text.
parser.parse(file);
