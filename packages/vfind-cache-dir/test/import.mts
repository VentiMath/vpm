import find from "vfind-cache-dir";
const path: string | null = find({
  name: "tool",
  create: true,
  files: "worker.ts",
});
const thunk: find.Join | null = find({ name: "tool", cwd: ".", thunk: true });
// @ts-expect-error The path result must be checked for null.
find({ name: "tool" }).trim();
