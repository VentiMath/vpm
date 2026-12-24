import { fdir, type Options, type ResultCallback } from "vfdir";
const options: Options = {
  filters: [(file, dir) => !dir && file.endsWith(".ts")],
  exclude: (name, path) => name === "vendor" || path.includes(".git/"),
  relativePaths: true,
  signal: { aborted: false },
};
const cb: ResultCallback = (err, paths) => {
  if (!err) paths.sort();
};
new fdir(options)
  .withMaxDepth(3)
  .globWithOptions(["*.ts"], { dot: true })
  .crawl("src")
  .withCallback(cb);
const builder = new fdir().withGlobFunction(
  (patterns: string[], min: number) => (file) => file.length >= min,
);
const names: Promise<string[]> = builder
  .globWithOptions(["*"], 2)
  .crawl()
  .withPromise();
// @ts-expect-error custom option is numeric
builder.globWithOptions(["*"], "abc");
