# Babel scope and syntax controls

Install the pinned comparison packages with `npm ci --ignore-scripts` here. The caller checks run on Node 24 and Bun. Each substitution uses a temporary directory and checks resolution from Babel Traverse.

## Globals

Run `node names.cjs` to regenerate the three compact JSON files from the MIT-licensed globals 16.3.0 dataset. The generator excludes seven newer browser interfaces absent from the 7.28.0 baseline. Run `node globals.cjs` and `bun globals.cjs` to verify every name and its position and compare actual Babel Traverse scope decisions for globals, unknown names and local shadowing. The benchmark includes JSON parsing separately from unchanged list membership checks. It does not time disk reads or claim a compiler speedup.

## Types

The fixture uses Babel Core, Parser, Traverse and Types 7.29.0. The Vite check also needs the pinned dependencies in [react-refresh-conformance](../react-refresh-conformance). Run these checks from the workspace root after installing the workspace.

```sh
npm --prefix scripts/react-refresh-conformance ci --ignore-scripts --no-audit --no-fund
npm --prefix scripts/babel-types-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/babel-types-conformance/types.cjs
bun scripts/babel-types-conformance/types.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vbabel-types scripts/babel-types-conformance/types.cjs
```

The contract compares 253 syntax kinds against 308 type names, rebuilds nodes from representative sources, checks references, assignments, clones, invalid fields and generated code, and runs Vite React 4.4.1 with the Emotion JSX import source. The four modes are development, server rendering, hot reload disabled and production. Benchmarks time individual operations separately from a warm React Refresh transform.

For an optional read-only application check, pass a local checkout and full commit ID to `node scripts/babel-types-conformance/checkout.cjs`. It reads committed source blobs, checks tree operations and compares generated React Refresh code with both VPM packages substituted. It never loads the checkout's configuration or runs its source.

Run `node scripts/babel-types-conformance/schema.cjs` after reviewing changes to the [MIT-licensed grammar](../../packages/vbabel-types/BABEL-LICENSE.txt). This projects data from the public metadata, including field constraints and alias relationships. Runtime validation and traversal are written separately. Run `node scripts/babel-types-conformance/exports.cjs` to update the ESM entry and declarations. The contract checks the grammar and the generator supports `--check`.

## Compat

Install the target selection controls with `npm --prefix targets-control ci --ignore-scripts` here. Regenerate the two data entry points with `node compat-data.cjs`. Their source is the MIT-licensed Babel compatibility dataset. The generator only reads data from the public subpaths, and the runtime has no dependencies.

Run `node compat.cjs` and `bun compat.cjs`. Each run substitutes the package under Babel's target selector and compares all plugin and module facts, development and production browser selections, support boundaries, plugin inclusion reasons and module intersections. The benchmarks measure warmed target selection with the same caller and browser data on both sides.

## Template

From this directory, also run `npm --prefix template-control ci --ignore-scripts`. The secondary fixture pins Babel Helpers 7.28.6 and Template 7.29.7. Run `node template.cjs` and `bun template.cjs` to check both Template versions. The test graph supplies the host parser and redirects the template entry for the unchanged callers. Tests compare replacement trees and invalid inputs, generate every helper in the pinned library, build four external helper wrappers and inject a template during React Refresh.

For the optional committed-source comparison, append `--templates` after the commit ID when running `checkout.cjs`. This substitutes VPM's syntax operations, scope globals, compatibility tables and templates together. The benchmark uses the same parser version on both sides and measures warmed reuse, immediate helpers and first-time TSX builds separately.
