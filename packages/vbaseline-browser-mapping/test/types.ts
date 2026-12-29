import baseline = require("vbaseline-browser-mapping");
const first: baseline.BrowserVersion = baseline.getCompatibleVersions({
  targetYear: 2025,
})[0];
// @ts-expect-error select by year or availability date
baseline.getCompatibleVersions({ targetYear: 2025, widelyAvailableOnDate: 0 });
// @ts-expect-error the application selector returns minima
baseline.getCompatibleVersions({ listAllCompatibleVersions: true });
