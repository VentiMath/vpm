import parser = require("vyargs-parser");
const opts: parser.Options = {
  boolean: ["save"],
  string: "cwd",
  normalize: "cwd",
};
const a: parser.Arguments = parser(["init", "public"], opts);
const v: string | number = a._[0];
void v;
// @ts-expect-error invalid name
parser([], { normalize: 1 });
