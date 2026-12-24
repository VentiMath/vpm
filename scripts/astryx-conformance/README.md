# Astryx and mobile tooling checks

Run from the repository root after linking workspaces.

~~~sh
npm --prefix scripts/astryx-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/astryx-conformance/commander.cjs
bun scripts/astryx-conformance/commander.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vcommander scripts/astryx-conformance/commander.cjs
~~~

The [vcommander](../../packages/vcommander) fixture dispatches 146 command
lines through both implementations. Handlers capture inputs, help and
hook order. No native project is synchronized. The cases include Astryx
global flags, theme and template subcommands, variadic paths, repeatable
upgrade inputs, invalid arguments and Capacitor sync flags.

A separate local check swapped only the Commander dependency for an
unchanged Astryx CLI 0.1.2. On Node 24 and Bun 1.4.4 the two versions
produced identical help for 25 command nodes and matching stdout, stderr
and exit codes for 23 invocations, including the JSON capability manifest.
These integration observations supplement the synthetic CI cases.
