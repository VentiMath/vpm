# vminimist

Parse command-line options with the familiar minimist API, coherent aliases,
own-property lookups and self-contained TypeScript declarations. Independently implemented against
**minimist 1.2.8**, with zero runtime dependencies. Supports Node.js 24+ and Bun,
CommonJS and native ES module default imports.

```js
const parse = require('vminimist')
// Also: import parse from 'vminimist'
const args = parse(['--port=08080', '-v', 'input.json'], {
  string: 'port',
  boolean: 'verbose',
  alias: { verbose: 'v' },
  default: { port: '8080' }
})
// { _: ['input.json'], verbose: true, v: true, port: '08080' }
```

## API

`parse(arguments, options?)` returns an ordinary object with an `_` array for
positionals. Arguments are a readonly array of strings or finite numbers; the
legacy empty-string input is also accepted. Inputs and configuration lists are
snapshotted before unknown-option callbacks run. Only own option properties and
own entries in alias/default dictionaries are used.

| Option | Contract |
| --- | --- |
| `string` | A name or readonly array of names whose values avoid numeric conversion. `_` applies to positionals. |
| `boolean` | A name/list initializes boolean flags to false (or their defaults). `true` treats long flags without `=` as booleans. |
| `alias` | Maps names to names/lists. Overlapping and cyclic definitions form one transitive group. String/boolean classification applies to every member. |
| `default` | Own values used when an option is absent. Values are not deeply cloned; opaque objects retain their identity. Parsing never writes through those objects. |
| `stopEarly` | Boolean. Append the remaining arguments unchanged after the first positional, even when the unknown callback declines it. |
| `--` | Boolean. Put arguments after the first `--` in a separate `result['--']` array. Otherwise append them unchanged to `_`. |
| `unknown` | Called with the original unknown token; returning exactly false skips it. Exceptions propagate. A grouped short token can invoke it once per unknown flag. |

Options may be omitted or null. Names must be nonempty strings, flags must be
booleans, dictionaries must be objects, and callbacks must be functions.
Malformed configuration throws TypeError. Unknown configuration fields are ignored.

The parser retains long options, `--name=value`, `--no-name`, clustered short
options, attached short values, repeated-value arrays and dotted names. It also
retains minimist's short-option grouping and negative-number token rules; use
`--count=-3` when supplying a negative value. Explicit string options preserve
numeric-looking identifiers. Numeric conversion uses JavaScript Number, including
its precision and overflow behavior; it is not a safe-integer validator.

TypeScript exports `Options` and `ParsedArgs` through the callable namespace.
Dynamic option values have type `unknown` and require narrowing; positionals and
the optional `--` array have element type `string | number`.

## Corrections and compatibility differences

- Internal dictionaries and own-property checks prevent names such as `toString`
  from colliding with inherited configuration. Output objects retain ordinary
  prototypes; colliding names become own data properties without invoking
  inherited setters.
- Aliases form complete groups. For `{a: 'b', b: 'c'}`, setting any member updates
  all three consistently. Boolean aliases correctly parse `--alias=false` as
  false. Dotted booleans use their full names, not an unrelated final segment.
- `_` and `--` are reserved output arrays. Options/defaults/aliases cannot write
  those names or descend into them. Paths containing `__proto__`, `constructor`
  or `prototype` are ignored, including through aliases and defaults. This is a
  stricter key policy than upstream, which already guards prototype pollution.
- Assigning through a scalar, repeated-value array or caller-owned default
  object throws `TypeError('conflicting argument paths')`. Descending through
  parser-created dotted objects is supported. This avoids modifying supplied
  default values or relying on incidental JavaScript errors.
- Argument and option getters are read once during snapshotting. Inherited
  options are ignored, invalid inputs fail without arbitrary value coercion, and
  callbacks cannot change later arguments/configuration during the same parse.
- Uppercase `E` in numeric exponents is accepted. Remaining numeric syntax follows
  the pinned baseline. Large `stopEarly` tails use non-variadic appending.

Defaults for an alias group use the first applicable configured default. For a
boolean group, an explicitly listed boolean name's default takes precedence over
other group members. Conflicting defaults should be avoided. Returned default
objects remain shared references; callers that mutate them must copy them first.

## Verification

```sh
node --test packages/vminimist/test/*.test.cjs
bun test packages/vminimist/test
npm run typecheck
node scripts/integration.cjs
bun scripts/integration.cjs
node scripts/check-media-archives.cjs
```

The tests run all **61 upstream tests with unchanged assertions**, using a small
Tape registration/assertion adapter for the built-in runner. **25 additional tests**
cover the corrections above, 5,000 generated upstream comparisons, 3,000-level
dotted paths, 2,000-link alias chains, large argument tails, getter counts,
module imports and source integrity.

The shared integration gate runs `vfunctions-framework`, the VPM counterpart to
Functions Framework 5.0.2, which uses this parser directly.
Six startup-option scenarios exercise defaults, CLI/environment precedence,
string preservation, paths, booleans, `--`, prototype-shaped names and invalid
signature rejection through the framework's actual `parseOptions` function.
[Current shared verification](../../IMPROVEMENTS.md#current-verification) and
[HTTP integration coverage](../../IMPROVEMENTS.md#the-integration-gate) are tracked
centrally. These checks do not deploy VPM into an application.

## Installation and provenance

Available from this workspace or as a package archive. Run
`bun pm pack --ignore-scripts` in this directory and install the resulting
`vminimist-1.2.8.tgz` with npm or Bun. The archive contains six files: source,
declarations, metadata, README, license and provenance. Tests and benchmarks stay
in the repository. Registry publication and automatic substitution are future work.

[PROVENANCE.json](PROVENANCE.json) records the verified npm archive integrity,
upstream revision, and hashes of the unchanged comparison source and test files.
[LICENSE](LICENSE) retains upstream's MIT license.

## Benchmarks

The startup workload preserves the six string fields read by Functions Framework 5.0.2. A compiled alias graph shares classifications across flag spellings. The scanner snapshots its input before running callbacks.

See [isolated Node and Bun results](bench/isolated/README.md) for the current implementation and commands. The [older comparison](bench/results) used a different harness. These timings measure one operation in a warm process.
