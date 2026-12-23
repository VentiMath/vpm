"use strict";
const { domainToASCII } = require("node:url");
const { isIP } = require("node:net");
const { getDomain } = require("vtldts");
const version = "6.1.1";
const privateDomains = { allowIcannDomains: true, allowPrivateDomains: true };
const contexts = { strict: 2, lax: 1, none: 0 };
const canonicalDomain = (raw) => {
  if (typeof raw !== "string") return null;
  const name = raw.trim().replace(/^\./, "").toLowerCase();
  if (!name || /[\s\/?#\\@]/.test(name)) return null;
  if (name.startsWith("[") && name.endsWith("]"))
    return isIP(name.slice(1, -1)) === 6 ? name.slice(1, -1) : null;
  if (name.includes(":")) return isIP(name) === 6 ? name : null;
  return domainToASCII(name) || null;
};
function domainMatch(host, domain) {
  const h = canonicalDomain(host),
    d = canonicalDomain(domain);
  return !!(h && d && (h === d || (!isIP(h) && h.endsWith("." + d))));
}
function defaultPath(path) {
  const i = path.lastIndexOf("/");
  return i > 0 && path[0] === "/" ? path.slice(0, i) : "/";
}
function pathMatch(path, prefix) {
  return (
    path === prefix ||
    (path.startsWith(prefix) &&
      (prefix.endsWith("/") || path[prefix.length] === "/"))
  );
}
function getPublicSuffix(domain, options = {}) {
  const name = canonicalDomain(domain);
  if (!name || isIP(name)) return undefined;
  const parts = name.split("."),
    last = parts.at(-1);
  if (
    options.allowSpecialUseDomain &&
    ["example", "invalid", "localhost", "test", "local"].includes(last)
  ) {
    if (parts.length > 1 || last === "localhost" || last === "invalid")
      return parts.slice(-2).join(".");
  }
  return getDomain(name, privateDomains) || undefined;
}

const invalid = /[\0-\x08\n-\x1f\x7f]/;
const stamp = (value) =>
  value instanceof Date ? value : new Date(value ?? Date.now());
const fields = [
  "key",
  "value",
  "domain",
  "path",
  "secure",
  "httpOnly",
  "extensions",
  "hostOnly",
  "pathIsDefault",
  "sameSite",
  "maxAge",
];
class Cookie {
  constructor(init = {}) {
    this.key = this.value = "";
    this.secure = this.httpOnly = false;
    this.extensions =
      this.domain =
      this.path =
      this.hostOnly =
      this.pathIsDefault =
      this.maxAge =
        null;
    for (const key of fields)
      if (init[key] !== undefined)
        this[key] =
          key === "extensions" && Array.isArray(init[key])
            ? [...init[key]]
            : init[key];
    this.creation = stamp(init.creation);
    this.lastAccessed = init.lastAccessed ? stamp(init.lastAccessed) : null;
    this.expires =
      init.expires && init.expires !== "Infinity"
        ? stamp(init.expires)
        : "Infinity";
  }
  static parse(line, options = {}) {
    if (typeof line !== "string" || invalid.test(line)) return undefined;
    const pairs = line.split(";");
    const head = pairs[0].trim();
    if (!head) return undefined;
    const eq = head.indexOf("=");
    if (eq <= 0 && !options.loose) return undefined;
    const key = eq > 0 ? head.slice(0, eq).trim() : "";
    const cookie = new Cookie({ key, value: head.slice(eq + 1).trim() });
    for (let i = 1; i < pairs.length; i++) {
      const attr = pairs[i].trim();
      if (!attr) continue;
      const index = attr.indexOf("=");
      const value = index < 0 ? "" : attr.slice(index + 1).trim();
      switch ((index < 0 ? attr : attr.slice(0, index)).trim().toLowerCase()) {
        case "secure":
          cookie.secure = true;
          break;
        case "httponly":
          cookie.httpOnly = true;
          break;
        case "max-age":
          if (/^-?\d+$/.test(value)) cookie.maxAge = Number(value);
          break;
        case "expires": {
          const ms = Date.parse(value);
          if (Number.isFinite(ms)) cookie.expires = new Date(ms);
          break;
        }
        case "path":
          cookie.path = value.startsWith("/") ? value : null;
          break;
        case "domain":
          if (value) cookie.domain = value.replace(/^\./, "").toLowerCase();
          break;
        case "samesite": {
          const policy = value.toLowerCase();
          cookie.sameSite = Object.hasOwn(contexts, policy)
            ? policy
            : undefined;
          break;
        }
        default:
          (cookie.extensions ??= []).push(attr);
      }
    }
    return cookie;
  }
  static fromJSON(raw) {
    try {
      const input = typeof raw === "string" ? JSON.parse(raw) : raw;
      return input && typeof input === "object" ? new Cookie(input) : undefined;
    } catch {
      return undefined;
    }
  }
  cookieString() {
    return this.key ? this.key + "=" + this.value : this.value;
  }
  toString() {
    const parts = [this.cookieString()];
    if (this.expires instanceof Date)
      parts.push("Expires=" + this.expires.toUTCString());
    if (this.maxAge !== null) parts.push("Max-Age=" + this.maxAge);
    if (this.domain && !this.hostOnly) parts.push("Domain=" + this.domain);
    if (this.path) parts.push("Path=" + this.path);
    if (this.secure) parts.push("Secure");
    if (this.httpOnly) parts.push("HttpOnly");
    if (this.sameSite)
      parts.push(
        "SameSite=" + this.sameSite[0].toUpperCase() + this.sameSite.slice(1),
      );
    return parts.concat(this.extensions || []).join("; ");
  }
  toJSON() {
    const dto = {};
    for (const key of fields) {
      const value = this[key];
      if (
        value != null &&
        value !== "" &&
        (value !== false || key === "hostOnly")
      )
        dto[key] = value;
    }
    for (const key of ["creation", "lastAccessed", "expires"])
      if (this[key] instanceof Date) dto[key] = this[key].toISOString();
    return dto;
  }
  clone() {
    return new Cookie(this.toJSON());
  }
  expiryTime(now = this.creation) {
    if (this.maxAge !== null)
      return this.maxAge <= 0 ? -Infinity : +now + this.maxAge * 1000;
    return this.expires === "Infinity" ? Infinity : +this.expires;
  }
}
class MemoryCookieStore {
  constructor() {
    this.synchronous = true;
    this.entries = new Map();
  }
}
function request(url, options, jar) {
  const target =
    url instanceof URL
      ? url
      : new URL(typeof url === "string" ? url : url.href);
  const host = canonicalDomain(target.hostname) || "";
  const local =
    jar.allowSecureOnLocal &&
    (host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "::1" ||
      (host.startsWith("127.") && isIP(host) === 4));
  const secure =
    options.secure ??
    (target.protocol === "https:" || target.protocol === "wss:" || local);
  const context = options.sameSiteContext?.toLowerCase();
  if (context !== undefined && !Object.hasOwn(contexts, context))
    throw new TypeError("Invalid cookie same-site context");
  return {
    host,
    secure,
    context,
    path: target.pathname || "/",
    now: stamp(options.now),
  };
}
function storageKey(cookie) {
  return JSON.stringify([cookie.domain, cookie.path, cookie.key]);
}
function cookieCompare(a, b) {
  return (
    (b.path?.length ?? 0) - (a.path?.length ?? 0) || a.creation - b.creation
  );
}

class CookieJar {
  constructor(store, options = {}) {
    if (store != null && !(store instanceof MemoryCookieStore))
      throw new TypeError("Expected a VPM memory store");
    if (typeof options === "boolean")
      options = { rejectPublicSuffixes: options };
    this.store = store ?? new MemoryCookieStore();
    this.enableLooseMode = !!(options.looseMode ?? options.enableLooseMode);
    this.rejectPublicSuffixes = options.rejectPublicSuffixes !== false;
    this.allowSpecialUseDomain = options.allowSpecialUseDomain !== false;
    this.allowSecureOnLocal = options.allowSecureOnLocal !== false;
    this.enforceSecureOriginOnStorage =
      options.enforceSecureOriginOnStorage !== false;
    this.prefixSecurity = options.prefixSecurity ?? "silent";
  }
  setCookieSync(input, url, options = {}) {
    const { host, path, secure, now, context } = request(url, options, this);
    const refuse = (message) => {
      if (!options.ignoreError) throw new Error(message);
    };
    const c =
      input instanceof Cookie
        ? input.clone()
        : Cookie.parse(input, { loose: options.loose ?? this.enableLooseMode });
    if (!c || invalid.test(c.cookieString()))
      return refuse("Cookie failed to parse");
    if (c.domain != null) {
      const d = canonicalDomain(c.domain);
      if (!d || c.domain.startsWith(".") || !domainMatch(host, d))
        return refuse("Cookie domain does not match the host");
      if (
        this.rejectPublicSuffixes &&
        !isIP(d) &&
        !getPublicSuffix(d, {
          allowSpecialUseDomain: this.allowSpecialUseDomain,
        })
      )
        return refuse("Cookie has domain set to a public suffix");
      c.hostOnly = false;
      c.domain = d;
    } else {
      c.domain = host;
      c.hostOnly = true;
    }
    if (!c.path) {
      c.path = defaultPath(path);
      c.pathIsDefault = true;
    }
    if (c.secure && !secure && this.enforceSecureOriginOnStorage)
      return refuse("Cookie is Secure but this is not a secure connection");
    if (context === "none" && (c.sameSite === "strict" || c.sameSite === "lax"))
      return refuse("Cookie has a SameSite restriction");
    if (this.prefixSecurity !== "unsafe-disabled") {
      const hostOnly = c.key.startsWith("__Host-");
      if (
        ((hostOnly || c.key.startsWith("__Secure-")) && !c.secure) ||
        (hostOnly && (!c.hostOnly || c.path !== "/" || c.pathIsDefault))
      ) {
        if (this.prefixSecurity === "strict")
          return refuse("Cookie violates its name prefix");
        return undefined;
      }
    }
    const entries = this.store.entries,
      k = storageKey(c);
    let prior = entries.get(k);
    if (
      prior &&
      prior.expiryTime(prior.lastAccessed ?? prior.creation) <= +now
    ) {
      entries.delete(k);
      prior = null;
    }
    if (options.http === false && (c.httpOnly || prior?.httpOnly))
      return refuse("Non-HTTP access to an HttpOnly cookie");
    // Keep creation order separate from the latest Max-Age clock.
    c.creation = prior?.creation ?? now;
    c.lastAccessed = now;
    const expires = c.expiryTime(now);
    if (expires <= +now) entries.delete(k);
    else entries.set(k, c);
    return c;
  }
  getCookiesSync(url, options = {}) {
    const { host, path, secure, now, context } = request(url, options, this);
    const results = [];
    for (const [key, c] of this.store.entries) {
      if (
        c.expiryTime(c.lastAccessed ?? c.creation) <= +now &&
        options.expire !== false
      ) {
        this.store.entries.delete(key);
        continue;
      }
      if (
        host !== c.domain &&
        (c.hostOnly || !host.endsWith("." + c.domain) || isIP(host))
      )
        continue;
      if (!options.allPaths && !pathMatch(path, c.path)) continue;
      if ((c.secure && !secure) || (c.httpOnly && options.http === false))
        continue;
      if (context && contexts[c.sameSite] > contexts[context]) continue;
      results.push(c);
    }
    if (options.sort !== false) results.sort(cookieCompare);
    return results;
  }
  getCookieStringSync(url, options) {
    return this.getCookiesSync(url, options)
      .map((c) => c.cookieString())
      .join("; ");
  }
  getSetCookieStringsSync(url, options) {
    return this.getCookiesSync(url, options).map((c) => c.toString());
  }
  removeAllCookiesSync() {
    this.store.entries.clear();
  }
  serializeSync() {
    return {
      version: "vtough-cookie@" + version,
      storeType: "MemoryCookieStore",
      rejectPublicSuffixes: this.rejectPublicSuffixes,
      enableLooseMode: this.enableLooseMode,
      allowSpecialUseDomain: this.allowSpecialUseDomain,
      allowSecureOnLocal: this.allowSecureOnLocal,
      enforceSecureOriginOnStorage: this.enforceSecureOriginOnStorage,
      prefixSecurity: this.prefixSecurity,
      cookies: Array.from(this.store.entries.values(), (c) => c.toJSON()),
    };
  }
  toJSON() {
    return this.serializeSync();
  }
  static deserializeSync(value, store) {
    const data = typeof value === "string" ? JSON.parse(value) : value;
    if (!Array.isArray(data?.cookies))
      throw new TypeError("Expected a cookie jar snapshot");
    const jar = new this(store, data);
    const next = new Map();
    for (const raw of data.cookies) {
      const c = Cookie.fromJSON(raw);
      if (
        !c ||
        typeof c.key !== "string" ||
        typeof c.value !== "string" ||
        invalid.test(c.cookieString()) ||
        typeof c.domain !== "string" ||
        typeof c.path !== "string" ||
        !c.path.startsWith("/")
      )
        throw new TypeError("Invalid cookie in snapshot");
      next.set(storageKey(c), c);
    }
    jar.store.entries = next;
    return jar;
  }
  static fromJSON(value) {
    return this.deserializeSync(value);
  }
  cloneSync() {
    return CookieJar.deserializeSync(this.serializeSync());
  }
}
module.exports = {
  Cookie,
  CookieJar,
  MemoryCookieStore,
  canonicalDomain,
  domainMatch,
  defaultPath,
  pathMatch,
  getPublicSuffix,
  cookieCompare,
  parse: Cookie.parse,
  fromJSON: Cookie.fromJSON,
  version,
};
