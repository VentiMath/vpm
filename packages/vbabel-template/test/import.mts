import template, {
  statement,
  createTemplate,
  type Parser,
} from "vbabel-template";
const name = statement("const NAME = 1;")({ NAME: "flag" });
const ast = template.program.ast`${name}`;
declare const parser: Parser;
createTemplate(parser)
  .statements("let a = 1;")()
  .map((n) => n.type);
ast.body.forEach((n) => n.type);
// @ts-expect-error a number is not a replacement node
template.expression("VALUE")({ VALUE: 2 });
