import * as api from "vheaders-polyfill";
const h = api.stringToHeaders("X: y");
h.get("x")?.toLowerCase();
const cookies: string[] = api.Headers.prototype.getSetCookie.call({
  get: () => null,
});
