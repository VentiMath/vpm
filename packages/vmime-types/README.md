# vmime-types

Independent MIME lookup and Content-Type helpers targeting `mime-types` 3.0.2.
Supports Node 24+ and Bun, with one runtime dependency: the pinned, immutable
[`vmime-db`](../vmime-db) standards dataset. The executable lookup, table
construction and header scanner are written in house.

```js
const mime = require('vmime-types');
mime.lookup('assets/app.js');                 // 'text/javascript'
mime.contentType('json');                    // 'application/json; charset=utf-8'
mime.extension('image/jpeg');                // 'jpg'
mime.charset('text/html');                   // 'UTF-8'
mime.lookup('file.unknown');                 // false
mime.contentType('text/html; CHARSET=ascii'); // unchanged
```

ES modules support default and named imports, for example
`import mime, { lookup } from 'vmime-types'`. TypeScript declarations are included.

## API

| Export | Behavior |
| --- | --- |
| `lookup(pathOrExtension)` | Resolves the final extension of a path, bare extension or dotted extension; returns a type or `false`. |
| `contentType(typeOrExtension)` | Resolves an extension or preserves a type, appending the default charset when absent; returns a header or `false`. |
| `charset(type)` / `charsets.lookup(type)` | Returns the catalog default charset, or `UTF-8` for a leading `text/*` type, or `false`. Does not return an explicit parameter's value. |
| `extension(type)` | Returns the first associated extension, or `false`. |
| `types` | Readonly extension → preferred type dictionary. |
| `extensions` | Readonly type → readonly extension array dictionary. |

Non-string and empty inputs return `false` without coercion. Matching is
case-insensitive; explicit header spelling and spacing are preserved.
`lookup()` retains native platform path behavior, including dotfiles and trailing
separators. It does not parse URLs, remove query strings or inspect file contents.
`contentType()` treats any string containing `/` as a media type, matching upstream.

## Compatibility and differences

All 1,239 extension choices and defaults for 2,522 types match 3.0.2 with
`mime-db` 1.54.0. This includes `.js` → `text/javascript`, `.xml` →
`application/xml` and `.mp4` → `video/mp4`. Older MIME datasets are not the target.
An independent integer ranking preserves the current registration-tree, registry,
media-family and length preferences, including equal-score tie order.

For structurally valid headers, `contentType()` recognizes whole, case-insensitive
charset parameter names. `CHARSET=ascii` does not get a duplicate charset;
`note="charset"` and `note="a; charset=ascii"` do get the missing default.
The scanner handles quoted pairs and empty semicolon-separated members in linear
time, without shared regular-expression state.

Malformed parameter syntax intentionally retains the previous VPM/upstream
recovery: read the leading type, then append its default unless the original
string contains the case-sensitive substring `charset`. This includes malformed
quotes, whitespace around `=`, trailing junk and duplicate charset parameters.
It is compatibility behavior, not header validation. `charset()` and `extension()`
only need the leading type. Express sends tolerated Content-Type values through
these helpers, so stricter rejection would change its responses.

Dictionaries, extension arrays, aliases and exports are immutable. Keep custom
mappings separately. The private upstream `_extensionConflicts` diagnostic is
omitted. No upstream executable source is shipped; the unchanged standards data
remains attributed in `vmime-db`.

## Verification and performance

The [conformance gate](../../scripts/mime-types-conformance/README.md) runs all
47 upstream tests unchanged on Node and Bun. Fourteen local tests cover every
mapping and type, 4,000 generated paths, quoted/malformed parameters, every ASCII
casing of `charset`, independent catalog ownership, immutable tables and native
ESM/CommonJS identity. The five database tests separately verify its data snapshot.

The HTTP integration gate exercises Express 5.3.0, send 1.2.1, accepts and type-is
through static files, GET/HEAD, ranges, typed responses and JSON parsing. Exact
archives are installed with npm and Bun, then checked on both runtimes and with
TypeScript. These checks do not assert compatibility for the older MIME 2.x copy
under form-data or that VentiMath has adopted this unreleased HTTP stack.

[Process-isolated benchmarks](bench/README.md) report lookup and startup costs,
including slower cases, source hashes and identical-code controls. These are
microbenchmarks; no application throughput or memory gain is claimed.

## Local installation

This package is not released yet. Pack `packages/vmime-db` and
`packages/vmime-types` with `bun pm pack`, then install both local archives:

```json
{
  "dependencies": {
    "vmime-types": "file:/absolute/path/vmime-types-3.0.2.tgz"
  },
  "overrides": {
    "vmime-db": "file:/absolute/path/vmime-db-0.1.0.tgz"
  }
}
```

## Provenance

[PROVENANCE.json](PROVENANCE.json) pins the 3.0.2 compatibility target and its
integrity, unchanged upstream test fixtures and the 1.54.0 dataset hash. Runtime
code is independent; upstream code exists only as test controls. MIT licensed;
upstream notices remain in [LICENSE](LICENSE).
