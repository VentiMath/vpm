# vjackspeak

Independent command-line configuration targeting **jackspeak 4.2.3**, verified
against the app's jackspeak 3.4.3/glob 10.5.0 caller. Node 24 and Bun 1.4.4.
Node's native `parseArgs` tokenizes arguments; VPM owns the option definitions,
validation, environment handling and help generation. The only runtime package
dependency is the independently written `visaacs-cliui`.

```js
import {jack} from 'vjackspeak';
const parser = jack({usage: 'math-tools [options] <files>'})
  .flag({verbose: {short: 'v'}})
  .num({count: {default: 3, validate: n => n > 0}})
  .optList({include: {short: 'I'}});
const {values, positionals} = parser.parse();
console.log(parser.usage());
```

Supports flags, strings, numbers, lists, short aliases/clusters, implicit boolean
negation, explicit `no-` options, allowed values, custom validators, config
values, environment defaults/writeback, positional stopping, help headings,
preformatted descriptions, Markdown, introspection and JSON configuration.
`parseRaw()` applies neither defaults nor environment writes. Numbers use
JavaScript numeric conversion, including exponent/hex notation and infinities;
invalid numeric CLI strings are rejected. Defaults are optional unless declared.

`envPrefix` enables reading and writing the provided `env` object or `process.env`.
Priority is CLI, environment, configured default. Boolean environment values use
`1`/`0`, lists use `delim` or newline, and an empty environment list becomes `[]`.
Values only reach the environment after successful parsing and validation.

Corrections over the target, with [reproductions](../../scripts/jackspeak-conformance/regressions.json):

- Removing an environment value restores the configured default. Loading the
  environment does not permanently overwrite the declared default.
- A failed registration reserves no names or short aliases. Entire field
  batches and configuration-default updates are validated before changing state.
- Custom validators apply to selected defaults as well as CLI values. Upstream
  can accept a default that its own validator rejects. An overriding CLI value
  is validated instead of an unused environment/default value.
- Column definitions, default arrays, allowed-value arrays and introspection
  snapshots are detached. Mutating a prior result or input does not reconfigure
  later parses.
- Help reflects newly added fields and the current terminal width. Markdown
  removes the invisible indentation markers used for terminal code blocks.

Names and values remain validated; error wording and inspection formatting can
differ. Errors carry `cause.code === 'JACKSPEAK'`; source information is attached
for failed `setConfigValues` calls. The informative getters return snapshots,
not mutable access to parser internals. This is the current object-options
`description(text, {pre})` API; the old boolean second argument is not added.

CommonJS and ESM export `jack`, `Jack` and the three configuration type guards.
`vjackspeak/min` aliases the same runtime; it is not a separate minified bundle.
Declarations infer field types, list values, allowed-value unions and whether a
default removes `undefined`, without requiring ambient Node types.

[Acceptance](../../scripts/jackspeak-conformance/README.md) includes current/app
comparisons, pinned upstream field-validation cases, unchanged glob CLI runs,
and fresh npm/Bun archives. [Measurements](bench/README.md) retain process-isolated
samples and controls. Built and tested; not yet publicly released or adopted.
