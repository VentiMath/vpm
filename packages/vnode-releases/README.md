# vnode-releases

Stable Node versions and support windows for Browserslist 4.30.0, generated from node-releases 2.0.71. There are no runtime dependencies.

```js
const { releases, schedule } = require("vnode-releases");
const latest = releases.at(-1).version;
const end = schedule.v24.end;
```

Browserslist can read its existing JSON paths through this package.

| Path | Contents |
| --- | --- |
| `vnode-releases/data/processed/envs.json` | 388 stable records containing only `version`, in ascending release order |
| `vnode-releases/data/release-schedule/release-schedule.json` | 27 lines keyed by release family with ISO `start` and `end` dates |

The two JSON files total 9,506 bytes, down from 61,442 in the source package. V8 versions, individual release dates, LTS names and security flags are outside this interface. The schedule includes Node 27. The seven Node 27 alpha builds are excluded from the release list at generation time, so earlier Browserslist versions also select only stable targets. Browserslist checks both tables for maintained versions.

The data is pinned, so upgrading requires regeneration and a caller comparison. See [generation and checks](../../scripts/browserslist-conformance#node-releases), [measurements](bench/results), [provenance](PROVENANCE.json) and [data license](NODE-RELEASES-LICENSE.txt).
