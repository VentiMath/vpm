# vbaseline-browser-mapping

Select minimum browser versions for a Baseline year or a Widely Available date. This implements the selector Browserslist 4.30.0 uses, with data from baseline-browser-mapping 2.11.46. No runtime dependencies.

```js
import { getCompatibleVersions } from "vbaseline-browser-mapping";

const core = getCompatibleVersions({ targetYear: 2024 });
const downstream = getCompatibleVersions({
  widelyAvailableOnDate: "2026-06-01",
  includeDownstreamBrowsers: true,
  includeKaiOS: true
});
```

A year selects the last change for each browser through December 31. A date, given as YYYY-MM-DD or milliseconds since the Unix epoch, selects changes from 30 calendar months earlier. The default is today's UTC date. Each call returns fresh records. A version of `"0"` indicates a date before Baseline.

UTC keeps date-only selections independent of host settings. For example, the first milestone on July 29, 2015 becomes Widely Available at midnight UTC on January 29, 2018. The original 2.11.46 selector returns Chrome 38 in UTC and version 0 in Los Angeles for that date. Both environments return Chrome 38 here. Invalid dates and conflicting options throw.

The first call loads 677 changes across 17 browser families. Ordinary usage-share queries never load the timeline. Full release lists, reporting formats, CLI output and staleness warnings are outside this package's scope.

[Tests and data generation](../../scripts/browserslist-conformance#baseline-browser-mapping) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)

The timeline contains modified data from [Web Platform DX's baseline-browser-mapping](https://github.com/web-platform-dx/baseline-browser-mapping) under [Apache 2.0](BASELINE-LICENSE.txt). The selector and projection code are MIT licensed.
