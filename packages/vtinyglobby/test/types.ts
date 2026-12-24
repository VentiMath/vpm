import g = require("vtinyglobby");
const files: string[] = g.globSync(["**/*.html"], {
  absolute: true,
  ignore: ["**/node_modules/**"],
});
const p: Promise<string[]> = g.glob({
  patterns: "**/*.ts",
  signal: { aborted: false },
});
// @ts-expect-error depth is numeric
g.glob("*", { deep: "1" });
