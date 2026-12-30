# vastryxdesign-cli

An offline English reference for Astryx 0.7.36. The package and executable are both
`vastryxdesign-cli`. Use an installed binary from a project script, for example
`bun run vastryxdesign-cli docs tokens`. Requires Node 24 or Bun 1.5.0.

~~scripts/astryx-cli-conformanceh
vastryxdesign-cli build "contest results table"
vastryxdesign-cli search "date picker" --limit 5
vastryxdesign-cli template table --skeleton
vastryxdesign-cli component Table Button
vastryxdesign-cli --json component Button --props
vastryxdesign-cli docs color overview
vastryxdesign-cli docs tokens/tokens-spacing
vastryxdesign-cli doctor src/Results.tsx
~~~

- `build` suggests a page, blocks and components. With no arguments it explains the workflow.
  Ranking favors exact names and matches across multiple words. It can differ from Astryx.
- `component` and `hook` list names or show details. `template` lists 58 pages and 751
  blocks. A template name always returns a layout outline. No files are written.
- `docs` covers the public topic list, token reference, styling and migration guides
  and their cataloged children. `theme` opens the theme guide.
- `doctor` inspects the working directory's package.json and the source files you
  name. It checks recognized static component imports, including re-exports.
  Unknown symbols, type-only imports and dynamic module resolution are outside this check.
  The version check examines the declared range without resolving a lockfile.

The CLI never runs project scripts. Its three runtime dependencies are VPM packages.
It omits upgrade codemods, scaffolding, swizzling, theme generation, MCP and remote
discovery. Keep upstream tooling separately for those tasks. Documentation examples
can mention commands belonging to that upstream CLI.

~~~js
import { query } from "vastryxdesign-cli";
const { data } = query("search", ["table"], { limit: 5 });
~~~

`--json` returns versioned results. Check the result type before consuming the data.
Text, help, result metadata, search order and the build playbook are VPM's own.
Unrecognized commands and write attempts fail with a nonzero status.

The [catalog](../../scripts/astryx-cli-conformance) contains licensed reference
data from public JSON commands, including documentation examples. No upstream
CLI implementation, source templates or project files are included.
[Notice](NOTICE.md) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
