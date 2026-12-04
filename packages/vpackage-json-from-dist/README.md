# vpackage-json-from-dist

Independent package metadata lookup targeting **package-json-from-dist 1.0.1**.
Zero dependencies. Node 24 and Bun 1.4.4.

```js
import {findPackageJson, loadPackageJson} from 'vpackage-json-from-dist';
const file = findPackageJson(import.meta.url);
const {name, version} = loadPackageJson(import.meta.url);
```

Accepts a filename, native file URL or `file://` string. Source files default to
`../package.json` relative to their directory; supply a different `pathFromSrc`
for deeper source layouts. In `dist`, it finds the package above the last `dist`
segment. Installed paths take precedence: the innermost `node_modules` boundary
identifies ordinary/scoped packages, including nested Bun/pnpm layouts. The
`.store/<id>/package` layout identifies its package content directory.

This is lexical location inference, not a filesystem search or symlink resolver.
As with upstream, source directories containing `dist` are ambiguous and builds
using another output directory require a suitable source fallback. `findPackageJson`
does not check whether the manifest exists. `loadPackageJson` reads and parses
fresh on every call; file and JSON errors remain visible. It does not cache,
normalize package fields or validate a schema.

Corrections over upstream:

- Direct children of `dist` resolve to the package root even when `pathFromSrc`
  points deeper than one source directory.
- Malformed `.store` paths fail with `ERR_INVALID_ARG_VALUE`, rather than using
  a substring of the store ID as a directory. Incomplete scoped names also fail.
- Normalized relative paths and Windows forward slashes identify the same
  package boundaries as their absolute native forms.

Both functions are named CommonJS/ESM exports. TypeScript may assert an expected
JSON shape with `loadPackageJson<T>()`; it does not add runtime validation.

[Acceptance](../../scripts/package-json-from-dist-conformance/README.md) covers
1,730 upstream comparisons, live JSON edits/errors, package-manager layouts,
Windows paths, unchanged glob/rimraf CLI callers and fresh installs.
[Measurements](bench/README.md) separate path lookup from fresh JSON reads.
Built and tested; public release and application adoption remain separate.
