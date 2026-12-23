"use strict";
const { URL, URLSearchParams } = require("node:url");
const defaults = new Map([
  ["http", 80],
  ["https", 443],
  ["ftp", 21],
  ["ws", 80],
  ["wss", 443],
]);
function ipv6(hostname) {
  const [left, right] = hostname.slice(1, -1).split("::");
  const groups = (s) =>
    s ? s.split(":").map((v) => Number.parseInt(v, 16)) : [];
  const head = groups(left),
    tail = groups(right);
  return [...head, ...Array(8 - head.length - tail.length).fill(0), ...tail];
}
function hostRecord(name, special) {
  if (name.startsWith("[")) return ipv6(name);
  if (special && /^\d+\.\d+\.\d+\.\d+$/.test(name)) {
    let word = 0;
    for (const byte of name.split(".")) word = word * 256 + Number(byte);
    return word;
  }
  return name;
}
function serializeHost(host) {
  if (typeof host === "number")
    return [
      host >>> 24,
      (host >>> 16) & 255,
      (host >>> 8) & 255,
      host & 255,
    ].join(".");
  if (!Array.isArray(host)) return host;
  // Only compress the first longest run of at least two zero words.
  let start = -1,
    length = 1;
  for (let i = 0; i < host.length; ) {
    if (host[i] !== 0) {
      i++;
      continue;
    }
    const from = i;
    while (i < host.length && host[i] === 0) i++;
    if (i - from > length) {
      start = from;
      length = i - from;
    }
  }
  const words = host.map((n) => n.toString(16));
  const address =
    start < 0
      ? words.join(":")
      : words.slice(0, start).join(":") +
        "::" +
        words.slice(start + length).join(":");
  return "[" + address + "]";
}
function toRecord(url) {
  const href = url.href,
    scheme = url.protocol.slice(0, -1);
  const authority = href.startsWith("//", scheme.length + 1);
  const pathname = url.pathname;
  const opaque = !authority && !pathname.startsWith("/");
  // Native getters collapse a bare ? or # into "". Inspect the serialized
  // delimiters so an empty component survives a parse/serialize round trip.
  const hash = href.indexOf("#"),
    question = href.indexOf("?");
  const end = hash < 0 ? href.length : hash;
  return {
    scheme,
    username: url.username,
    password: url.password,
    host: authority
      ? hostRecord(url.hostname, defaults.has(scheme) || scheme === "file")
      : null,
    port: url.port === "" ? null : Number(url.port),
    path: opaque ? pathname : pathname ? pathname.slice(1).split("/") : [],
    query:
      question !== -1 && question < end ? href.slice(question + 1, end) : null,
    fragment: hash < 0 ? null : href.slice(hash + 1),
  };
}
function hasAnOpaquePath(record) {
  return typeof record.path === "string";
}
function cannotHaveAUsernamePasswordPort(record) {
  return record.host === null || record.host === "" || record.scheme === "file";
}
function serializePath(record) {
  if (hasAnOpaquePath(record)) return record.path;
  return record.path.length ? "/" + record.path.join("/") : "";
}
function serializeInteger(n) {
  return String(n);
}
function endpoint(record) {
  return (
    serializeHost(record.host) + (record.port === null ? "" : ":" + record.port)
  );
}
function serializeURL(record, excludeFragment = false) {
  let text = record.scheme + ":";
  if (record.host !== null) {
    text += "//";
    if (record.username || record.password)
      text +=
        record.username + (record.password ? ":" + record.password : "") + "@";
    text += endpoint(record);
  } else if (
    !hasAnOpaquePath(record) &&
    record.path.length > 1 &&
    record.path[0] === ""
  )
    text += "/.";
  text += serializePath(record);
  if (record.query !== null) text += "?" + record.query;
  if (!excludeFragment && record.fragment !== null)
    text += "#" + record.fragment;
  return text;
}
function serializeURLOrigin(record) {
  if (defaults.has(record.scheme))
    return record.scheme + "://" + endpoint(record);
  if (record.scheme === "blob") {
    const inner = URL.parse(serializePath(record));
    if (inner && (inner.protocol === "http:" || inner.protocol === "https:"))
      return inner.origin;
  }
  return "null";
}
function setTheUsername(record, text) {
  const temp = new URL("https://example.invalid");
  temp.username = text;
  record.username = temp.username;
}
function setThePassword(record, text) {
  const temp = new URL("https://example.invalid");
  temp.password = text;
  record.password = temp.password;
}
// The DOM setters enter the URL machine at one component. Use the native
// setter for its escaping rules, leaving all unrelated record fields intact.
function update(record, part, text) {
  const url = URL.parse(serializeURL(record));
  if (!url) return null;
  const clean = String(text).replace(/[\r\n\t]/g, "");
  switch (part) {
    case "scheme start": {
      const name = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(clean);
      if (!name) return null;
      url.protocol = name[1] + ":";
      record.scheme = url.protocol.slice(0, -1);
      record.port = url.port === "" ? null : Number(url.port);
      break;
    }
    case "host":
    case "hostname": {
      const name = clean.split(/[/?#]/, 1)[0];
      if (
        name.includes("@") ||
        (part === "hostname" &&
          name.slice(name.lastIndexOf("]") + 1).includes(":"))
      )
        return null;
      if (!URL.parse(url.protocol + "//" + name + "/")) return null;
      url[part] = clean;
      const normalized = toRecord(url);
      record.host = normalized.host;
      record.port = normalized.port;
      break;
    }
    case "port": {
      const n = /^\d+/.exec(clean);
      if (!n || Number(n[0]) > 65535 || cannotHaveAUsernamePasswordPort(record))
        return null;
      url.port = n[0];
      record.port = url.port === "" ? null : Number(url.port);
      break;
    }
    case "path start": {
      if (hasAnOpaquePath(record)) return null;
      const prefix = serializePath(record);
      url.pathname = prefix + (clean.startsWith("/") ? "" : "/") + clean;
      record.path = toRecord(url).path;
      break;
    }
    case "query":
      url.search = "?" + (record.query ?? "") + clean;
      record.query = toRecord(url).query;
      break;
    case "fragment":
      url.hash = "#" + (record.fragment ?? "") + clean;
      record.fragment = toRecord(url).fragment;
      break;
    default:
      throw new TypeError("Unsupported URL state " + part);
  }
  return record;
}
function parseURL(text, options) {
  const base = options?.baseURL;
  const url =
    base == null ? URL.parse(text) : URL.parse(text, serializeURL(base));
  return url ? toRecord(url) : null;
}
function basicURLParse(text, options) {
  if (options?.stateOverride)
    return update(options.url, options.stateOverride, text);
  const record = parseURL(text, options);
  return options?.url && record ? Object.assign(options.url, record) : record;
}
function digit(byte) {
  if (byte >= 48 && byte <= 57) return byte - 48;
  const folded = byte | 32;
  return folded >= 97 && folded <= 102 ? folded - 87 : -1;
}
function percentDecodeBytes(bytes) {
  const output = new Uint8Array(bytes.length);
  let written = 0;
  for (let i = 0; i < bytes.length; i++) {
    let c = bytes[i];
    if (c === 37 && i + 2 < bytes.length) {
      const h = digit(bytes[i + 1]),
        l = digit(bytes[i + 2]);
      if (h >= 0 && l >= 0) {
        c = h * 16 + l;
        i += 2;
      }
    }
    output[written++] = c;
  }
  return written === bytes.length ? output : output.subarray(0, written);
}
const encoder = new TextEncoder();
function percentDecodeString(text) {
  const bytes = encoder.encode(text);
  return bytes.includes(37) ? percentDecodeBytes(bytes) : bytes;
}
module.exports = {
  URL,
  URLSearchParams,
  parseURL,
  basicURLParse,
  serializeURL,
  serializeURLOrigin,
  serializeHost,
  serializePath,
  serializeInteger,
  hasAnOpaquePath,
  cannotHaveAUsernamePasswordPort,
  setTheUsername,
  setThePassword,
  percentDecodeBytes,
  percentDecodeString,
};
