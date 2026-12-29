# vpirates

Synchronous CommonJS source hooks for Babel Register and similar tools. The reference is `pirates` 4.0.7. This package has no runtime dependencies.

```js
import { addHook } from "vpirates";
import { createRequire } from "node:module";

const load = createRequire(import.meta.url);
const stop = addHook(source => source.replace("__MODE__", "preview"), {
  extensions: [".cjs"],
  matcher: filename => filename.endsWith("settings.cjs"),
});
try {
  load("./settings.cjs");
} finally {
  stop();
}
```

The hook receives source text and a filename and must return a string. Use a single dotted extension or an array. The aliases in priority order are `extensions`, `exts`, `extension` and `ext`. The default is `.js`. Matchers receive absolute paths. Dependency directories are skipped unless `ignoreNodeModules` is false.

A single handler per extension runs transforms in registration order. Revert functions can run repeatedly and in any order. Removing the final registration restores the previous descriptor unless another installer has taken over. Duplicate extensions run once. Invalid hooks, matchers and extension lists fail at registration. These checks intentionally reject malformed inputs earlier than the control.

Compilers that emit JavaScript can pass `output: "javascript"`. Node then skips its own TypeScript pass on changed output from a single hook. Passthroughs and multiple matching hooks keep the original format and native handling.

## Runtime boundaries

Hooks apply to subsequent CommonJS loads. They do not evict cached modules or intercept the native ESM loader. Bun can process TypeScript before the CommonJS compiler runs. For matched JSX and TSX files with no existing loader, VPM passes the source directly to the compiler hook so typed input reaches Babel. The hook must produce code the runtime can execute.

[Register comparisons](../../scripts/pirates-conformance) · [Measurements](bench/results)
