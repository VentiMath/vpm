import figures = require("vinquirer-figures");
const label: string = figures.replaceSymbols(
  figures.default.tick + figures.mainSymbols.line,
);
void label;
// @ts-expect-error boolean options only
figures.replaceSymbols("✔", { useFallback: "yes" });
