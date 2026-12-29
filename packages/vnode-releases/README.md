# vnode-releases

Node versions and support windows for Browserslist 4.28.1. The data matches the application’s node-releases 2.0.36 snapshot. There are no runtime dependencies.

```js
const { releases, schedule } = require("vnode-releases");
const latest = releases.at(-1).version;
const end = schedule.v24.end;
```

Browserslist can read its existing JSON paths through this package.

| Path | Contents |
| --- | --- |
| `vnode-releases/data/processed/envs.json` | 359 records containing only `version`, in ascending release order |
| `vnode-releases/data/release-schedule/release-schedule.json` | 26 lines keyed by release family with ISO `start` and `end` dates |

The two JSON files total 8,831 bytes, down from 40,004 in the source package. V8 versions, individual release dates, LTS names and security flags are outside this interface. The schedule can contain a family before any of its releases appear. Browserslist checks both tables for maintained versions.

The data is pinned, so upgrading requires regeneration and a caller comparison. See [generation and checks](../../scripts/browserslist-conformance#node-releases), [measurements](bench/results), [provenance](PROVENANCE.json) and [data license](NODE-RELEASES-LICENSE.txt).
