# Storage and Functions helper release

Pack a committed snapshot from the root of the repository.

```sh
node scripts/pack-app-release.cjs --family vread-package-up --ref HEAD --tag vread-package-up-11.0.0 --out /tmp/functions-helpers
node scripts/check-app-release.cjs /tmp/functions-helpers
```

After publication repeat the second command with `--published`. The seven
packages install behind five transitive dependency overrides. The queue and
Unicode converter use pinned internal URLs. The framework calls the raw
package reader with `normalize: false`. Check other callers before using
that override in a different dependency graph.

The staged check places exact archives at SDK import sites. The public
check uses ordinary npm and Bun resolution and verifies installed file
hashes and unchanged locks after clean reinstallation. Both run the CLI,
CommonJS and ESM loading, a 25-file Storage batch with synthetic handles,
error decoding and multipart XML parsing on Node and Bun. The XML parser's
CommonJS build embeds its own number converter. The ESM source imports
`strnum` and exercises the override.
