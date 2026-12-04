# vwhich

Independent PATH lookup targeting **which 7.0.0**. Uses the in-house `visexe`
executable checker; no upstream runtime. Node 24 and Bun 1.4.4.

```js
import which, {sync} from 'vwhich';
await which('node');
sync('node', {all: true});
await which('missing', {nothrow: true}); // null
```

`path`, `pathExt`, `delimiter`, `all` and `nothrow` follow the current API.
Search is ordered and lazy, with no result/stat cache. Quoted PATH entries,
empty current-directory segments, explicit paths, `./` prefixes, symlinks,
Windows current-directory precedence and PATHEXT candidate order are covered.
`all` preserves upstream's order and duplicate matches. Missing commands have
code `ENOENT`, or return null with `nothrow`, in either sync or promise mode.
No command is launched and no environment or working directory is changed.

CommonJS exports a callable function with `.sync`; ESM provides a default and
named `sync`. Optional error-first callbacks preserve the older which 2 calling
convention. Unlike version 2, an explicit empty `path` means the current
directory, and the option is `delimiter`, not `colon`. Current API semantics
are the target; the unchanged cross-spawn 7.0.6 caller passes its used contract.

The `vwhich` CLI accepts `-a`, `-s` and `--`, returning exit status 1 if any
command is missing. It actually looks up commands after `--`: upstream 7.0.0
silently discards them. No-argument invocations fail with usage guidance. To
invoke the script explicitly with Bun while preserving a literal `--`, use
`bun run --bun path/to/bin/vwhich.cjs -- -- command`; the first separator is
consumed by Bun's launcher.

[Acceptance](../../scripts/which-conformance/README.md) covers real temporary
files, the unchanged cross-spawn resolver, current/app controls, Windows-shaped
candidate generation, CLI behavior and fresh npm/Bun archives with TS7 consumers.
Native Windows process launch is not certified. [Measurements](bench/README.md)
are filesystem lookups, not application or whole-build performance claims.

Built and tested; public release and VentiMath adoption remain separate.
