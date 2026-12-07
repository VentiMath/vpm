# vmedia-typer

Independent bare media-type parsing, validation and formatting, targeting
**media-typer 2.0.0**. Zero runtime dependencies. Node 24+, Bun, CommonJS/native
ESM and self-contained TypeScript declarations.

```js
const {parse, format, test} = require('vmedia-typer');
// ESM: import {parse, format, test} from 'vmedia-typer';
parse('Application/Problem+JSON');
// {type: 'application', subtype: 'problem', suffix: 'json'}
format({type:'text', subtype:'html'}); // 'text/html'
test('text/html'); // true
```

## API and caller compatibility

The root entry follows the current **bare type** contract: outer spaces/tabs and
Content-Type parameters are rejected. `parse(string)` returns a mutable lowercase
`{type, subtype, suffix}` record, splitting at the last `+`. An absent suffix has
an own value of `undefined`. `test(string)` reports syntax validity; both reject
nonstring arguments with `TypeError` without coercion. `format({type, subtype,
suffix?})` preserves casing and requires string fields, with undefined suffix
meaning absent. Invalid input fails with generic errors that do not echo it.

`vmedia-typer/legacy` provides the established 1.1.1 caller contract: outer ASCII
spaces are accepted by parse/test, and null suffix means absent. The current
entry rejects null suffix. The adapter shares the independent scanner/formatter;
it does not retain upstream runtime. Existing HTTP caller checks use it explicitly.

The restricted-name grammar allows 1–127 ASCII characters in each type/subtype,
starting with a letter/digit. Type continuation permits `!#$&^_-`; subtype also
permits `.` and `+`. This deliberately preserves the upstream alphabet rather than
claiming a registry lookup or broader RFC support. Parameters belong to
[vcontent-type](../vcontent-type). Exports are frozen; parsed records are not.

## Retained improvements

- Validate ASCII before lowercase conversion. The 1.1.1 Kelvin-sign behavior
  remains rejected; 2.0.0 already validates ASCII before folding.
- Round-trip every accepted parsed subtype, including multiple plus signs,
  an empty suffix and punctuation-leading suffixes. A separate suffix cannot
  contain another `+`, which would move the split boundary.
- Enforce 127 characters on the complete subtype **including** suffix. Upstream
  2.0.0 can still format a longer value that its parser rejects.
- Explicit argument types, strict full-input checks and isolated mutable results.

Current upstream rejects an empty suffix when formatting even though it parses
`text/x+`. VPM intentionally preserves the trailing plus. It also accepts the
punctuation suffixes its parser accepts. These behavioral differences are tested;
no demonstrated security vulnerability or application speedup is claimed.

## Verification

```sh
node --test packages/vmedia-typer/test/*.test.cjs
bun test packages/vmedia-typer/test
npm --prefix scripts/media-typer-conformance ci --ignore-scripts
node scripts/media-typer-conformance/run.cjs --upstream
node scripts/media-typer-conformance/run.cjs
bun scripts/media-typer-conformance/run.cjs
```

14 local tests retain all earlier compatibility regressions, compare every UTF-16
code unit in both name components, and check 20,000 generated parse/format
round trips across current and legacy APIs. The original 2.0.0 suite passes
37 cases on each runtime, with one explicit empty-suffix round-trip adaptation
and no skips. The unchanged upstream controls also pass all 37. Native module
identity, installed declarations and actual HTTP callers are checked through the
shared archive/integration gates. [Record](../../scripts/media-typer-conformance/verification.json).

## Performance

```sh
node packages/vmedia-typer/bench/compare.cjs
bun packages/vmedia-typer/bench/compare.cjs
```

[Node](bench/results/node.json) and [Bun](bench/results/bun.json) compare current
2.0.0 in separate processes: four pairs, two same-upstream controls, source hashes
and untimed result checks. These are isolated operations, not HTTP throughput.

| Case | Node 24 upstream / VPM ns | Bun 1.4.4 upstream / VPM ns |
| --- | ---: | ---: |
| test lowercase | 39 / 29 | 13 / 30 |
| test uppercase | 41 / 33 | 14 / 29 |
| test long | 218 / 285 | 78 / 133 |
| test invalid | 26 / 16 | 7 / 21 |
| parse short | 84 / 69 | 107 / 118 |
| parse suffix | 160 / 145 | 152 / 155 |
| parse mixed case | 131 / 115 | 141 / 146 |
| format | 59 / 33 | 19 / 18 |

The records include per-process ranges and controls; directions within that
variation are unestablished. Scanner costs vary by name length and runtime, so
there is no blanket speedup claim. [Historical results](bench/HISTORY.md) are kept
separately and do not describe this implementation.

## Packaging and provenance

Version 2.0.0 matches the current upstream target; consumer release and application
adoption remain separate. Both entries use independently written [names.cjs](names.cjs).
[PROVENANCE.json](PROVENANCE.json) pins original comparison source; original code
is confined to excluded fixtures and acceptance archives. MIT notices are retained
in [LICENSE](LICENSE). The package has no runtime dependencies.
