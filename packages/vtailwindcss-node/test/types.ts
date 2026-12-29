import {
  compile,
  optimize,
  toSourceMap,
  Features,
  type Compiler,
} from "vtailwindcss-node";
async function check() {
  const c: Compiler = await compile("@tailwind utilities;", {
    base: ".",
    onDependency() {},
  });
  const out: string = c.build(c.features & Features.Utilities ? ["flex"] : []);
  const map = toSourceMap(c.buildSourceMap());
  const code: string = optimize(out, { map: map.raw, minify: true }).code;
  // @ts-expect-error send encoded maps to the optimizer
  optimize(code, { map: c.buildSourceMap() });
}
