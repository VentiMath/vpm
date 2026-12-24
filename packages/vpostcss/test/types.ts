import postcss = require("vpostcss");
const plugin: postcss.Plugin = {
  postcssPlugin: "url",
  Once(sheet, { result }) {
    sheet.walkDecls(/image/, (decl) => decl.warn(result, "rewrite"));
  },
};
const r: postcss.Result = postcss(plugin).process("a{x:y}").sync();
const line: number | undefined = r.root.first?.source?.start.line;
// @ts-expect-error CSS input is text or a root
postcss().process(1);
