import { addHook, type Options, type RevertFunction } from "vpirates";
const opts: Options = {
  exts: [".ts", ".tsx"] as const,
  matcher: (path) => path.endsWith(".tsx"),
  ignoreNodeModules: false,
};
const revert: RevertFunction = addHook(
  (code, file) => (file ? code : ""),
  opts,
);
revert();
// @ts-expect-error Hooks must return source text
addHook(async (code) => code);
