import pkg = require("vpkg-dir");
const maybeRoot: string | null = pkg.sync("tools");
const pending: Promise<string | null> = pkg();
// @ts-expect-error The starting directory must be a path string.
pkg({ cwd: "." });
// @ts-expect-error Missing manifests yield null.
const found: string = pkg.sync();
