"use strict";

// Validate explicit hrefs separately from recognizing links in ordinary prose.
// Relative paths, fragments and query strings are legitimate editor targets.
const supported = new Set([
  "http",
  "https",
  "ftp",
  "ftps",
  "mailto",
  "tel",
  "sms",
  "cid",
  "xmpp",
  "callto",
]);
const forbidden = new Set(["javascript", "vbscript", "data", "file", "blob"]);
const whitespace =
  /[\s\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/gu;
function isAllowedUri(uri, protocols = []) {
  if (uri == null) return true;
  if (typeof uri !== "string") return false;
  const value = uri.replace(whitespace, "");
  const colon = value.indexOf(":");
  if (colon < 0) return true;
  const prefix = value.slice(0, colon);
  if (/[/?#]/.test(prefix)) return true;
  const scheme = prefix.toLowerCase();
  if (supported.has(scheme)) return true;
  if (forbidden.has(scheme) || !/^[a-z][a-z0-9+.-]*$/.test(scheme))
    return false;
  return protocols.some(
    (p) => (typeof p === "string" ? p : p.scheme).toLowerCase() === scheme,
  );
}

// Bare hosts use a deliberately small vocabulary for editor prose. Explicit
// HTTP(S) links do not depend on a list of top-level domains.
const endings = new Set(
  "org com net edu gov io ai app co dev math info ca uk us de fr it es in jp cn au nz eu me xyz cc ly gg gl tv sh biz tech school site online link pages cloud".split(
    " ",
  ),
);
const authority = /^[a-z][a-z\d+.-]*:\/\//i;
const mailbox = /^[a-z0-9._%+-]+@([a-z0-9.-]+)$/i;
function domain(host) {
  if (!host.includes(".") || host.length > 253) return false;
  const parts = host.toLowerCase().split(".");
  return (
    endings.has(parts.at(-1)) &&
    parts.every(
      (x) =>
        x.length <= 63 &&
        /^[a-z0-9-]+$/.test(x) &&
        !x.startsWith("-") &&
        !x.endsWith("-"),
    )
  );
}
function destination(text, options) {
  if (!text || text.length > 8192 || /[\s<>\\]/u.test(text)) return;
  const email = mailbox.exec(text);
  if (email) return domain(email[1]) ? "mailto:" + text : undefined;
  if (/^mailto:/i.test(text))
    return mailbox.test(text.slice(7)) ? text : undefined;
  const explicit = authority.test(text);
  if (!explicit) {
    const host = text.split(/[/?#]/, 1)[0].replace(/:\d+$/, "");
    if (!domain(host)) return;
  }
  const url = explicit ? text : options.defaultProtocol + "://" + text;
  if (!isAllowedUri(url, options.protocols) || !URL.canParse(url)) return;
  return url;
}
function trimEnd(text) {
  // A balanced closing parenthesis can be part of a URL.
  let n = text.length,
    balance = 0;
  for (const ch of text) balance += ch === "(" ? 1 : ch === ")" ? -1 : 0;
  while (n) {
    const tail = text[n - 1];
    if (tail === ")" && balance < 0) balance++;
    else if (!".,;:!?]}’”'\"".includes(tail)) break;
    n--;
  }
  return n;
}
function matches(text, options, accept) {
  const hits = [];
  for (const word of text.matchAll(/[^\s<>\ufffc]+/gu)) {
    const start = word[0].match(/^[([{"'“‘]*/u)[0].length;
    const end = start + trimEnd(word[0].slice(start));
    if (end <= start) continue;
    const token = word[0].slice(start, end);
    const href = destination(token, options);
    if (href && accept(href))
      hits.push({ index: word.index + start, text: token, data: { href } });
  }
  return hits;
}
module.exports = { isAllowedUri, matches, destination };
