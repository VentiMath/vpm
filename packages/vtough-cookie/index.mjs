import api from "./index.cjs";
export const {
  Cookie,
  CookieJar,
  MemoryCookieStore,
  canonicalDomain,
  domainMatch,
  defaultPath,
  pathMatch,
  getPublicSuffix,
  cookieCompare,
  parse,
  fromJSON,
  version,
} = api;
