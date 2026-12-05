# Glob command-line acceptance

Current control: glob-bin 1.1.0 at e116e985b0f8f15a312242035c181f7d900f5e5a.
Runs the actual shipped `bin-min.mjs`, including its bundled glob 13.0.1.
The installed app control is glob 10.5.0's `bin.mjs`, under the Google HTTP
client's rimraf dependency. These are test-only controls; no upstream runtime
ships in vglob-bin. Application baseline: 7293da0f687f37ef506fd0e3e3daaaba41e35348.

- `contract.cjs`: 156 CLI comparisons/checks across both controls, including
  wildcard/brace/extglob patterns, literal paths, defaults, traversal/match flags,
  repeated ignores, cwd/root, invalid arguments, help and library version output.
  Match sets are compared without promising an order; help wording is VPM-owned.
- `commands.cjs`: actual direct children, unmatched patterns, argument prefixes,
  nonzero exits, missing commands, signal termination, known-shell commands and
  literal filename passing. Local runs exercise sh, bash and zsh; fish is checked
  when installed. Shell-metacharacter fixtures must not create a marker file.
- `regressions.cjs`: reproduce cwd literal preservation, launch-directory leaks,
  ignored backslash-separator flags and command cwd against current upstream.
  `regressions.json` retains the observed results.
- Six package tests cover failure before commands, async traversal errors,
  literal expansion, slow consumers, early-closing pipes and stderr diagnostics.
- `archives.cjs`: recursively pack the entire 15-package VPM closure, pin internal
  dependencies to exact local archives, fresh/frozen npm+Bun installs without
  overrides, execute both installed v-prefixed bins, and repeat runtime acceptance
  on Node and Bun. No registry substitutes enter the runtime closure.

Run `npm ci --ignore-scripts` here, then the scripts with Node and Bun. Run archives
with Node. Local acceptance is macOS; Linux is covered by CI, and native Windows
integration remains outside this pass. Shell commands and files belong entirely
to disposable synthetic fixtures; no application data or production command runs.
