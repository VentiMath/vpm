import api = require("vwhatwg-url");
import wrapper = require("vwhatwg-url/webidl2js-wrapper");
wrapper.URL.install({}, ["Window"]);
const baseURL = api.parseURL("https://example.org/");
const record = api.parseURL("a", { baseURL });
if (record) {
  const host = record.host === null ? null : api.serializeHost(record.host);
  api.basicURLParse("page", { url: record, stateOverride: "path start" });
  // @ts-expect-error state names are explicit
  api.basicURLParse("page", { url: record, stateOverride: "unsupported" });
}
