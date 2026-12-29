# vbrowserslist

Resolve the browser queries a JavaScript build uses to select its targets. The public API follows Browserslist 4.30.0 within the scope below.

```js
import browserslist from "vbrowserslist";

const production = browserslist([">0.2%", "not dead", "not op_mini all"]);
const development = browserslist.resolve(undefined, {
  path: process.cwd(),
  env: "development",
});
```

## Selection

- Combine global usage percentages, coverage, defaults, dead browsers, exact releases, ranges, last versions or major lines, previews, release dates and Baseline years. Use commas or `or` for union, `and` for intersection and `not` to subtract.
- Select Node lines and Electron versions. The Node data records one observation per minor line. Mobile mapping follows desktop data for Android Chrome, Firefox, IE Mobile and the Chromium era of Android.
- Read environment sections from the nearest `package.json`, `.browserslistrc` or `browserslist` file. An explicit query bypasses discovery. Configuration is read again on each lookup. The bounded cache holds up to 64 short query results, returns copies and respects `BROWSERSLIST_DISABLE_CACHE`.

The four VPM data packages supply global observations, Baseline dates and runtime versions. The Firefox ESR line (153) and the `dead` groups follow the target snapshot. Refresh them alongside the data. Safari TP sorts after numeric versions, including when a query places it before an integer major. Country data, custom usage files, feature selectors, external configuration packages, query ASTs and command-line maintenance are outside this build. Unsupported selectors throw.

See the [caller checks](../../scripts/browserslist-conformance#browserslist) and [isolated measurements](bench/results).
