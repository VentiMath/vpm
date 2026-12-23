"use strict";
const core = require("vtldts-core");

const data = require("./rules.json");

// Store one entry per suffix. A wildcard lives on its fixed tail.
// Bits 0/1 encode exact rules by section, 2/3 wildcards, 4/5 exceptions.
const index = new Map();
function add(list, section) {
  for (const rule of list) {
    const skip = rule.startsWith("*.") ? 2 : rule.startsWith("!") ? 1 : 0;
    const key = rule.slice(skip);
    const flag = section << (skip === 2 ? 2 : skip === 1 ? 4 : 0);
    index.set(key, (index.get(key) || 0) | flag);
    if (key.includes("xn--"))
      for (const alias of data.aliases[key] || [])
        index.set(alias, (index.get(alias) || 0) | flag);
  }
}
add(data.icann, 1);
add(data.private, 2);

function lookup(host, options, out) {
  const mask =
    (options.allowIcannDomains ? 1 : 0) | (options.allowPrivateDomains ? 2 : 0);
  // Both ASCII and Unicode spellings of the suffix are in the index.
  // A match carries an offset in the original host, regardless of spelling.
  let previous = 0,
    from = 0,
    section = 0;
  for (;;) {
    const bits = index.get(host.slice(from)) || 0;
    const dot = host.indexOf(".", from);
    if ((bits >> 4) & mask) {
      section = (bits >> 4) & mask;
      from = dot + 1;
      break;
    }
    if (bits & mask) {
      section = bits & mask;
      break;
    }
    if ((bits >> 2) & mask) {
      section = (bits >> 2) & mask;
      from = previous;
      break;
    }
    if (dot < 0) break;
    previous = from;
    from = dot + 1;
  }
  out.publicSuffix = host.slice(from);
  out.isIcann = section === 1;
  out.isPrivate = section === 2;
}
function read(value, options, step) {
  return core.parseImpl(value, step, lookup, options, core.getEmptyResult());
}
function parse(value, options) {
  return read(value, options, 5);
}
function getDomain(value, options) {
  return read(value, options, 3).domain;
}
function getPublicSuffix(value, options) {
  return read(value, options, 2).publicSuffix;
}
function getHostname(value, options) {
  return read(value, options, 0).hostname;
}
function getSubdomain(value, options) {
  return read(value, options, 4).subdomain;
}
function getDomainWithoutSuffix(value, options) {
  return parse(value, options).domainWithoutSuffix;
}
function getFullDomain(value, options) {
  const result = read(value, options, 3);
  return result.domain === null ? null : result.hostname;
}
module.exports = {
  parse,
  getDomain,
  getPublicSuffix,
  getHostname,
  getSubdomain,
  getDomainWithoutSuffix,
  getFullDomain,
};
