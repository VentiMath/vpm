import postcss, {
  parse,
  rule,
  type Plugin,
  type Root,
  type Declaration,
} from "vpostcss";
const plugin: Plugin = {
  postcssPlugin: "demo",
  Declaration(d) {
    const x: Declaration = d;
    x.value = "red";
  },
};
const doc: Root = parse(".a { color: green; }");
doc.append(rule({ selector: "b" }));
const css: string = (
  await postcss([plugin]).process(doc, {
    map: { inline: false, annotation: false },
  })
).css;
// @ts-expect-error unknown parser
postcss().process("a{}", { parser: "other" });
