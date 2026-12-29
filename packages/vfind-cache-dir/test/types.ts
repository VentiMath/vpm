import cache = require("vfind-cache-dir");
const dir: string | null = cache({ name: "@babel/register" });
const join = cache({
  name: "worker",
  thunk: true,
  files: ["one", "two"] as const,
});
if (join) {
  const target: string = join("data", "entry.json");
  // @ts-expect-error Only string path segments are accepted.
  join(12);
}
declare const opts: cache.Options;
const result: string | cache.Join | null = cache(opts);
// @ts-expect-error A name is required.
cache({ cwd: "." });
