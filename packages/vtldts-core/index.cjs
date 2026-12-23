"use strict";
const { isIP } = require("node:net");
const { domainToASCII } = require("node:url");
const standard = Object.freeze({
  allowIcannDomains: true,
  allowPrivateDomains: false,
  detectIp: true,
  detectSpecialUse: false,
  extraSuffixes: null,
  extractHostname: true,
  mixedInputs: true,
  validHosts: null,
  validateHostname: true,
});
function setDefaults(options) {
  const complete = { ...standard };
  if (options)
    for (const key of Object.keys(standard))
      if (options[key] !== undefined) complete[key] = options[key];
  return complete;
}
function getEmptyResult() {
  return {
    hostname: null,
    isIp: null,
    publicSuffix: null,
    isIcann: null,
    isPrivate: null,
    domain: null,
    domainWithoutSuffix: null,
    subdomain: null,
    isSpecialUse: null,
  };
}
function resetResult(out) {
  out.hostname =
    out.isIp =
    out.publicSuffix =
    out.isIcann =
    out.isPrivate =
    out.domain =
    out.domainWithoutSuffix =
    out.subdomain =
    out.isSpecialUse =
      null;
}
const common = new Set(["com", "org", "edu", "net", "gov", "de"]);
function fastPathLookup(host, options, out) {
  if (!options.allowIcannDomains || options.allowPrivateDomains) return false;
  const at = host.lastIndexOf(".");
  if (at < 0) return false;
  const suffix = host.slice(at + 1);
  if (!common.has(suffix)) return false;
  out.publicSuffix = suffix;
  out.isIcann = true;
  out.isPrivate = false;
  return true;
}
function unroot(value) {
  let end = value.length;
  while (end > 1 && value.charCodeAt(end - 1) === 46) end--;
  return value.slice(0, end);
}
// CookieJar supplies a bare hostname. Only inspect authority syntax when the
// input actually carries it. Keep Unicode labels in the caller's spelling.
function hostname(value) {
  const text = value.trim();
  if (!/[A-Z\/@:?#\\[\]]/.test(text)) return unroot(text);
  let authority = text.replace(/^(?:[a-z][\w+.-]*:)?\/\//i, "");
  const end = authority.search(/[/?#\\]/);
  if (end !== -1) authority = authority.slice(0, end);
  authority = authority.slice(authority.lastIndexOf("@") + 1).toLowerCase();
  if (authority.startsWith("[")) {
    const close = authority.indexOf("]");
    if (close < 0 || !/^(?::\d*)?$/.test(authority.slice(close + 1))) return "";
    return authority.slice(1, close);
  }
  if (
    authority.includes(":") &&
    authority.indexOf(":") === authority.lastIndexOf(":")
  ) {
    if (!/:\d*$/.test(authority)) return "";
    authority = authority.slice(0, authority.indexOf(":"));
  }
  return unroot(authority);
}
function valid(host) {
  if (
    host.length > 253 ||
    (host[0] === "." && host[1] === ".") ||
    /[\0-\x20\x7f%!#$&'()*+,/:;<=>?@[\\\]^`{|}~]/.test(host)
  )
    return false;
  for (let i = host[0] === "." ? 1 : 0; i < host.length; ) {
    let end = host.indexOf(".", i);
    if (end < 0) end = host.length;
    if (i === end || end - i > 63 || host[i] === "-" || host[end - 1] === "-")
      return false;
    i = end + 1;
  }
  return true;
}
// Most jar requests supply an already lowercased DNS name. A single scan
// establishes both label boundaries and the absence of authority syntax.
// Numeric final labels still need runtime parsing.
function simple(host) {
  if (host.length > 253 || host.charCodeAt(host.length - 1) < 97) return false;
  let size = 0;
  for (let i = 0; i < host.length; i++) {
    const c = host.charCodeAt(i);
    if (c === 46) {
      if (!size || host.charCodeAt(i - 1) === 45) return false;
      size = 0;
      continue;
    }
    if (++size > 63) return false;
    if ((c >= 97 && c <= 122) || (c >= 48 && c <= 57) || (c === 45 && size > 1))
      continue;
    return false;
  }
  return (
    size > 0 &&
    !(
      size >= 2 &&
      host.charCodeAt(host.length - size) === 48 &&
      host.charCodeAt(host.length - size + 1) === 120
    )
  );
}
function parseImpl(value, step, lookup, options, out) {
  resetResult(out);
  if (typeof value !== "string" || !value) return out;
  if (!simple(value)) return normalize(value, step, lookup, options, out);
  out.hostname = value;
  out.isIp = false;
  return finish(value, step, lookup, options, out);
}
function normalize(value, step, lookup, options, out) {
  const host =
    options?.extractHostname === false ? unroot(value) : hostname(value);
  if (!host) return out;
  out.isIp = false;
  if (options?.detectIp !== false) {
    // URL numeric hosts include dotted shorthand and hexadecimal IPv4.
    const tail = host.slice(host.lastIndexOf(".") + 1);
    if (host.includes(":")) out.isIp = isIP(host) === 6;
    else if (/^(?:\d+|0x[0-9a-f]*)$/i.test(tail)) {
      const ascii = isIP(host) === 4 ? host : domainToASCII(host);
      if (!ascii || isIP(ascii) !== 4) return out;
      out.isIp = true;
    }
  }
  if (
    !out.isIp &&
    options?.extractHostname !== false &&
    options?.validateHostname !== false &&
    !valid(host)
  )
    return out;
  out.hostname = host;
  if (out.isIp) return out;
  return finish(host, step, lookup, options, out);
}
function finish(host, step, lookup, options, out) {
  if (step === 0) return out;
  const rules =
    options == null
      ? standard
      : {
          allowIcannDomains: options.allowIcannDomains !== false,
          allowPrivateDomains: options.allowPrivateDomains === true,
        };
  lookup(host, rules, out);
  const suffix = out.publicSuffix;
  if (
    step === 2 ||
    !suffix ||
    host.length <= suffix.length + 1 ||
    host[host.length - 1 - suffix.length] !== "." ||
    !host.endsWith(suffix)
  )
    return out;
  const cut = host.length - suffix.length - 1;
  const start = host.lastIndexOf(".", cut - 1) + 1;
  if (start === cut) return out;
  out.domain = host.slice(start);
  if (step === 3) return out;
  out.subdomain = start > 1 ? host.slice(0, start - 1) : "";
  if (step !== 4) out.domainWithoutSuffix = host.slice(start, cut);
  return out;
}
module.exports = {
  getEmptyResult,
  resetResult,
  fastPathLookup,
  parseImpl,
  setDefaults,
};
