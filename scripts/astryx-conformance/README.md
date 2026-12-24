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

## Project modules

~~~sh
npm --prefix scripts/astryx-conformance/themes ci --ignore-scripts --no-audit --no-fund
node scripts/astryx-conformance/jiti.cjs
bun scripts/astryx-conformance/jiti.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vjiti scripts/astryx-conformance/jiti.cjs
~~~

The [vjiti](../../packages/vjiti) fixture compares 13 observations with
Jiti 2.7.0, including an edited TypeScript entry, an extensionless palette
and the URL import form used for Tailwind plugins. Package tests also check
cache restoration, local dependency edits, isolated graphs and icon TSX.

A separate integration check on Node 24 and Bun 1.4.4 used the source for
@astryxdesign/theme-neutral 0.1.2 with its real core and icon dependencies.
Both loaders produced the same token JSON, icon names, component display
names and props for all 26 icons. The application's icon-size plugin also
produced matching standard and arbitrary-size utility declarations. These
are loader and output checks. The app's installed package pins are unchanged.

The same local check matched Jiti 2.6.1, the version installed under
Tailwind's Node adapter. A separate stateful .mjs probe disabled both
caches and imported one plugin URL twice. On Node 24, Jiti 2.7.0 returned
the same instance, while vjiti evaluated it again. On Bun both evaluated
it again. Interpret the plugin timing with that difference in mind.
