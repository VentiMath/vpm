import dir = require("vfdir");
const source = new dir.fdir()
  .withBasePath()
  .withDirs()
  .glob("src/**/*.tsx")
  .crawl();
const results: string[] = source.sync();
// @ts-expect-error path separator must be a slash
new dir.fdir().withPathSeparator("!");
// @ts-expect-error predicate must return a boolean
new dir.fdir().filter((name) => name);
