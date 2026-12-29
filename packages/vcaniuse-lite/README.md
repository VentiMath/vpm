# vcaniuse-lite

Global usage, release dates and version data for Browserslist 4.30.0. Targets caniuse-lite 1.0.30001835. There are no runtime dependencies.

```js
const { agents } = require("vcaniuse-lite");
const usage = agents.chrome.usage_global["158"];
const release = agents.chrome.release_date["159"];
```

Each browser has a version list with its original empty slots. Browserslist excludes the final three slots when selecting released versions. Removing empty slots too early can hide a stable Safari release. Release times are Unix seconds, with null for missing dates. Usage values are percentages.

Only global data ships with the package. The application uses a global share threshold, exclusion rules and the latest versions of three browser families. The `agents`, `feature` and `region` entry points under `dist/unpacker/` are available to Browserslist. The last two decode supplied records from this data revision. Regional usage and feature files are excluded, so country-specific and `supports` queries require a separate dataset and are outside this package's scope.

The [checks](../../scripts/browserslist-conformance#caniuse-lite) exercise the combined browser target selection. The [measurements](bench/results) time global queries with the browser data loaded.

## Data credits

[Can I Use](https://caniuse.com/) by Alexis Deveria and contributors, via [caniuse-lite](https://github.com/browserslist/caniuse-lite), is licensed under [Creative Commons Attribution 4.0](CANIUSE-LICENSE.txt). VPM stores aligned version, date and usage columns, restores the original slot positions and generates dictionaries for the optional decoders. The new implementation is MIT licensed. See [provenance](PROVENANCE.json).
