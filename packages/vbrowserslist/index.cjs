"use strict";
const { lookup, publicConfig, BrowserslistError } = require("./config.cjs");
const { agents } = require("vcaniuse-lite");
const defaults = ["> 0.5%", "last 2 versions", "Firefox ESR", "not dead"];
const aliases = {
  fx: "firefox",
  ff: "firefox",
  ios: "ios_saf",
  explorer: "ie",
  blackberry: "bb",
  explorermobile: "ie_mob",
  operamini: "op_mini",
  operamobile: "op_mob",
  chromeandroid: "and_chr",
  firefoxandroid: "and_ff",
  ucandroid: "and_uc",
  qqandroid: "and_qq",
};
const desktopNames = {
  and_chr: "chrome",
  and_ff: "firefox",
  ie_mob: "ie",
  android: "chrome",
};
const data = {},
  globalUsage = {},
  versionAliases = {};
const names = Object.keys(agents);
for (const name of names) {
  const { versions, usage_global, release_date } = agents[name];
  data[name] = {
    name,
    versions: versions.filter(Boolean),
    released: versions.slice(0, -3).filter(Boolean),
    releaseDate: release_date,
  };
  const joined = (versionAliases[name] = {});
  for (const v of data[name].versions) {
    globalUsage[name + " " + v] = usage_global[v];
    if (v.includes("-")) for (const part of v.split("-")) joined[part] = v;
  }
}
const popular = Object.entries(globalUsage).sort((a, b) => b[1] - a[1]);
const adoption = new Map(popular.filter(([, share]) => share > 0));
const desktopAndroid = {};
for (const key of ["versions", "released"]) {
  desktopAndroid[key] = data.android[key]
    .slice(0, -1)
    .concat(data.chrome[key].filter((v) => +v >= 37));
}
let nodeLines;
function nodeVersions() {
  return (nodeLines ??= require("vnode-releases").releases.map(
    (r) => r.version,
  ));
}
function fail(message) {
  throw new BrowserslistError(message);
}
function family(name) {
  if (Object.hasOwn(aliases, name)) return aliases[name];
  if (name === "node" || name === "electron" || Object.hasOwn(data, name))
    return name;
  fail("Unknown browser " + name);
}
function catalog(name, mobile) {
  if (!mobile || !Object.hasOwn(desktopNames, name)) return data[name];
  return name === "android" ? desktopAndroid : data[desktopNames[name]];
}
function releases(name, mobile) {
  if (name === "node") return nodeVersions();
  if (name === "electron")
    return Object.keys(require("velectron-to-chromium").versions);
  return catalog(name, mobile).released;
}
function label(name, v) {
  if (name === "electron")
    return "chrome " + require("velectron-to-chromium").versions[v];
  return name + " " + v;
}
function parts(v) {
  return v.split("-", 1)[0].split(".").map(Number);
}
function cmp(a, b) {
  for (let i = 0; i < 3; i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d) return d;
  }
  return 0;
}
function accepts(a, op, b) {
  return compareSign(cmp(a, b), op);
}
function compareSign(d, op) {
  switch (op) {
    case ">":
      return d > 0;
    case "<":
      return d < 0;
    case ">=":
      return d >= 0;
    case "<=":
      return d <= 0;
  }
}
// Merged releases (for example iOS 16.6–16.7) are indivisible. Keep the
// bucket when any part of the interval intersects the requested range.
function interval(name, mobile, op, lo, hi) {
  const low = parts(lo),
    high = hi && parts(hi);
  return releases(name, mobile)
    .filter((v) => {
      if (v === "all") return false;
      const ends = v.split("-");
      const a = parts(ends[0]),
        z = ends.length === 1 ? a : parts(ends[1]);
      if (high) return cmp(z, low) >= 0 && cmp(a, high) <= 0;
      return accepts(op[0] === ">" ? z : a, op, low);
    })
    .map((v) => label(name, v));
}
function exact(name, version, options) {
  let match;
  if (name === "node") {
    match = nodeVersions().findLast(
      (v) => v === version || v.startsWith(version + "."),
    );
  } else if (name === "electron") {
    const [major, minor = "0"] = version.split(".");
    const key = major + "." + minor;
    if (Object.hasOwn(require("velectron-to-chromium").versions, key))
      match = key;
  } else {
    const { versions } = catalog(name, options.mobileToDesktop);
    const v = version === "tp" ? "TP" : version;
    const alternate = v.endsWith(".0") ? v.slice(0, -2) : v + ".0";
    match =
      versions.find((x) => x === v) ||
      versionAliases[name][v] ||
      versions.find((x) => x === alternate) ||
      versionAliases[name][alternate];
    if (!match && versions.length === 1 && v !== "all" && v !== "TP")
      match = versions[0];
  }
  if (match) return [label(name, match)];
  if (options.ignoreUnknownVersions) return [];
  fail("Unknown version " + version + " of " + name);
}
function recent(name, count, major, mobile) {
  let available = releases(name, mobile);
  if (!count) return [];
  // Older stock Android and Opera Mobile releases preceded the switch
  // to a rolling Chromium release. They are not the previous minor line.
  if (name === "op_mob" || (name === "android" && !mobile))
    available = available.slice(-1);
  if (major) {
    const majors = new Set();
    let i = available.length;
    while (i > 0) {
      majors.add(available[i - 1].split(".", 1)[0]);
      if (majors.size > count) break;
      i--;
    }
    available = available.slice(i);
  } else available = available.slice(-count);
  return available.map((v) => label(name, v));
}
const baselineNames = {
  chrome_android: "and_chr",
  firefox_android: "and_ff",
  safari_ios: "ios_saf",
};
function select(q, options) {
  const mobile = options.mobileToDesktop;
  if (q === "defaults") return combine(defaults, options);
  if (q === "dead")
    return ["baidu", "bb", "ie", "ie_mob"]
      .flatMap((k) => releases(k, mobile).map((v) => label(k, v)))
      .concat(interval("op_mob", mobile, "<=", "12.1"), "samsung 4");
  if (q === "firefox esr" || q === "ff esr") return ["firefox 153"];
  if (q === "current node") return ["node " + process.versions.node];
  if (q === "maintained node versions") {
    const today = new Date().toISOString().slice(0, 10);
    return Object.entries(require("vnode-releases").schedule).flatMap(
      ([k, s]) =>
        s.start <= today && today < s.end
          ? exact("node", k.slice(1), { ignoreUnknownVersions: true })
          : [],
    );
  }
  let m;
  if ((m = /^([<>]=?)\s*(\d*\.?\d+)%$/.exec(q))) {
    const [, op, n] = m,
      out = [],
      cutoff = +n;
    for (const [key, value] of popular) {
      if (op[0] === ">" && value < cutoff) break;
      if (compareSign(value - cutoff, op)) out.push(key);
    }
    return out;
  }
  if ((m = /^cover\s+(\d*\.?\d+)%$/.exec(q))) {
    let remaining = +m[1];
    const out = [];
    for (const [key, value] of adoption) {
      if (remaining <= 0) break;
      remaining -= value;
      out.push(key);
    }
    return out;
  }
  if (
    (m = /^last (\d+) (?:(?!major )([a-z_]+) )?(major )?versions?$/.exec(q))
  ) {
    const major = !!m[3];
    return (m[2] ? [family(m[2])] : names).flatMap((k) =>
      recent(k, +m[1], major, mobile),
    );
  }
  if ((m = /^unreleased(?: ([a-z_]+))? versions?$/.exec(q))) {
    return (m[1] ? [family(m[1])] : names).flatMap((name) => {
      const c = catalog(name, mobile);
      if (!c) fail("No previews for " + name);
      return c.versions.slice(c.released.length).map((v) => label(name, v));
    });
  }
  if ((m = /^since (\d{4}(?:-\d\d(?:-\d\d)?)?)$/.exec(q))) {
    const start = Date.parse(m[1]) / 1000;
    if (!Number.isFinite(start)) fail("Invalid date " + m[1]);
    return names.flatMap((name) => {
      const source = mobile && desktopNames[name] ? desktopNames[name] : name;
      return catalog(name, mobile)
        .released.filter((v) => {
          const from = name === "android" && parseInt(v) < 37 ? name : source;
          return data[from].releaseDate[v] >= start;
        })
        .map((v) => label(name, v));
    });
  }
  if (
    (m =
      /^baseline (?:(\d{4})|widely available(?: on (\d{4}-\d\d-\d\d))?)$/.exec(
        q,
      ))
  ) {
    const constraints = m[1]
      ? { targetYear: +m[1] }
      : { widelyAvailableOnDate: m[2] };
    return require("vbaseline-browser-mapping")
      .getCompatibleVersions(constraints)
      .flatMap(({ browser, version }) =>
        interval(baselineNames[browser] || browser, mobile, ">=", version),
      );
  }
  if ((m = /^([a-z_]+)\s*([<>]=?)\s*(\d+(?:\.\d+){0,2})$/.exec(q)))
    return interval(family(m[1]), mobile, m[2], m[3]);
  if ((m = /^([a-z_]+) (\d+(?:\.\d+){0,2})\s*-\s*(\d+(?:\.\d+){0,2})$/.exec(q)))
    return interval(family(m[1]), mobile, ">=", m[2], m[3]);
  if ((m = /^([a-z_]+) (\d+(?:\.\d+){0,2}|tp|all)$/.exec(q)))
    return exact(family(m[1]), m[2], options);
  fail("Unsupported browser query " + q);
}
function combine(queries, options) {
  const result = new Set();
  let first = true;
  for (const line of queries) {
    if (typeof line !== "string") fail("Expected a browser query string");
    const terms = line
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .split(/(,| or | and )/);
    for (let i = 0; i < terms.length; i += 2) {
      const q = terms[i].trim();
      if (!q) continue;
      const exclude = q.startsWith("not ");
      if (exclude && first)
        fail("An exclusion needs a preceding browser selection");
      const group = select(exclude ? q.slice(4) : q, options);
      if (exclude) for (const item of group) result.delete(item);
      else if (terms[i - 1] === " and ") {
        const allowed = new Set(group);
        for (const item of result) if (!allowed.has(item)) result.delete(item);
      } else for (const item of group) result.add(item);
      first = false;
    }
  }
  return result;
}
// Reuse sort keys for the bounded browser tables. User-supplied strings
// and Node releases never grow this index.
const sortKeys = new Map();
for (const browser of names) {
  for (const v of catalog(browser, true).versions.concat(
    data[browser].versions,
  )) {
    const s = label(browser, v);
    sortKeys.set(s, { s, browser, version: parts(v) });
  }
}
function sorted(set) {
  return Array.from(set, (s) => {
    const known = sortKeys.get(s);
    if (known) return known;
    const [browser, v] = s.split(" ");
    return { s, browser, version: parts(v) };
  })
    .sort((a, b) =>
      a.browser === b.browser
        ? cmp(b.version, a.version)
        : a.browser < b.browser
          ? -1
          : 1,
    )
    .map((x) => x.s);
}
const memo = new Map();
function resolve(input, options = {}) {
  const { query = input ?? defaults, file } =
    input == null ? lookup(options) : {};
  const queries = typeof query === "string" ? [query] : query;
  if (!Array.isArray(queries) || !queries.every((v) => typeof v === "string"))
    fail("Expected a query or list of queries");
  const cacheable =
    !process.env.BROWSERSLIST_DISABLE_CACHE &&
    queries.length <= 32 &&
    queries.every((v) => v.length <= 512);
  const key =
    cacheable &&
    JSON.stringify([
      !!options.mobileToDesktop,
      !!options.ignoreUnknownVersions,
      new Date().toISOString().slice(0, 10),
      queries,
    ]);
  const hit = key && memo.get(key);
  if (hit) return { browsers: hit.slice(), configFile: file };
  const browsers = sorted(combine(queries, options));
  if (key) {
    if (memo.size >= 64) memo.delete(memo.keys().next().value);
    memo.set(key, browsers.slice());
  }
  return { browsers, configFile: file };
}
function browserslist(query, options) {
  return resolve(query, options).browsers;
}
function coverage(list, region) {
  if (region != null) fail("Only global coverage is available");
  return list.reduce((sum, key) => sum + (adoption.get(key) || 0), 0);
}
Object.assign(browserslist, publicConfig, {
  resolve,
  defaults,
  aliases,
  desktopNames,
  versionAliases,
  data,
  usage: { global: globalUsage },
  coverage,
  clearCaches() {
    memo.clear();
  },
});
Object.defineProperty(browserslist, "nodeVersions", {
  get: nodeVersions,
  enumerable: true,
});
module.exports = browserslist;
