import {
  getCompatibleVersions,
  type Options,
  type BrowserVersion,
} from "vbaseline-browser-mapping";
const options: Options = {
  widelyAvailableOnDate: "2025-01-31",
  includeDownstreamBrowsers: true,
};
const releases: BrowserVersion[] = getCompatibleVersions(options);
