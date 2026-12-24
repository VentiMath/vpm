# Tailwind resolver checks

Install the locked controls with `npm ci --ignore-scripts` in this directory
and in `current`. Run each script here with both Node 24 and Bun.

## vtapable

`hooks.cjs` compares 300 deterministic dispatch traces per baseline with
tapable 2.3.0 and 2.3.6. It then runs the matching, unmodified enhanced-resolve
5.20.0 and 5.27.3 against vtapable in temporary module trees. Each resolver
must load VPM hooks, resolve a stylesheet and report a missing file.
The [measurements](../../packages/vtapable/bench/results) compare with the
installed tapable 2.3.0, including the synchronous callback path used by
the resolver. They time the hooks in isolation.

In an isolated production build of the application, installing the packed
hooks under the resolver's expected name kept all 11 requests and all 44 CSS
asset paths and SHA-256 hashes identical. The hook benchmark still shows
higher callback and promise dispatch costs on both runtimes. These are small
per-call costs and do not establish a change in total build time.
