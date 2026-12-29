# Babel scope and syntax controls

Install the pinned comparison packages with `npm ci --ignore-scripts` here. The caller checks run on Node 24 and Bun. Each substitution uses a temporary directory and checks resolution from Babel Traverse.

## Globals

Run `node names.cjs` to regenerate the three compact JSON files from the MIT-licensed globals 16.3.0 dataset. The generator excludes seven newer browser interfaces absent from the 7.28.0 baseline. Run `node globals.cjs` and `bun globals.cjs` to verify every name and its position and compare actual Babel Traverse scope decisions for globals, unknown names and local shadowing. The benchmark includes JSON parsing separately from unchanged list membership checks. It does not time disk reads or claim a compiler speedup.
