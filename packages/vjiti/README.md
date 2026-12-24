# vjiti

Load trusted project modules relative to the tool requesting them. This
independent package targets the async Jiti 2.7.0 interface used by Astryx
and the plugin fallback in Tailwind's Node adapter. There are no runtime
dependencies or disk transpilation caches.

~~~js
import { createJiti } from "vjiti"

const jiti = createJiti(import.meta.url, { moduleCache: false, jsx: true })
const mod = await jiti.import("./theme.ts", { default: true })
const theme = mod.tokens ? mod : Object.values(mod).find(t => t?.tokens)
~~~

A default import returns the export if present and the namespace otherwise.
Named themes, CommonJS entries, JSON, file URLs and extensionless local
imports are covered. Without the default option, a plugin can also expose
properties directly on its default export. Use resolve for paths and
esmResolve for file URLs.

## Runtime scope

- Node 24 uses native module loading and a temporary hook limited to the
  requested graph. TypeScript uses the runtime's supported syntax. With
  jsx enabled, the Node adapter handles the neutral theme's self-closing
  React icon components with an optional identifier spread. The registry
  needs React in scope. General JSX compilation is outside this subset.
- Bun 1.4.4 loads TSX natively. For an uncached import it scans relative
  imports, saves local cache entries and restores them on return. If Bun
  resolves a newly added JS entry to a same-name TS sibling, the loader
  refuses to run that sibling. Restart the tool to refresh resolution.
- moduleCache defaults to true. Use false for short-lived CLI builds that
  need fresh entry points and local ESM dependencies. Node retains unique
  module URLs for the life of the process. Avoid indefinite reload loops.
  Dependency packages and nested CommonJS requires retain native caching.
- This is an async loader for trusted files. Loading runs the module.
  It has no synchronous Jiti require, arbitrary source evaluator, bundler
  transforms or project alias system. fsCache is accepted for caller
  compatibility and never writes files.

## Evidence

[Caller comparisons](../../scripts/astryx-conformance) cover theme and
plugin imports. [Benchmarks](bench/results) include resolution and
evaluation with both caches disabled. A repeated Node plugin import is
cheaper upstream because Jiti reuses the evaluated .mjs module in this
case. VPM reevaluates it. On Bun, tracking and restoring local imports
adds work to uncached loads. The measurements cover individual operations,
excluding the rest of the build.
