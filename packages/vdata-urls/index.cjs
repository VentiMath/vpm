"use strict";
const { Buffer } = require("node:buffer");
const { parseURL, serializeURL, percentDecodeString } = require("vwhatwg-url");
const MIMEType = require("vwhatwg-mimetype");

function whitespace(code) {
  return code === 32 || code === 9 || code === 10 || code === 12 || code === 13;
}
function media(text) {
  const name = text.startsWith(";") ? "text/plain" + text : text;
  return (
    (name && MIMEType.parse(name)) ||
    new MIMEType("text/plain;charset=US-ASCII")
  );
}
// The runtime base64 reader accepts additional punctuation and silently
// truncates malformed input. Apply the Fetch alphabet and padding rules first.
function forgiving(bytes) {
  let s = Buffer.from(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  ).toString("latin1");
  s = s.replace(/[\t\n\f\r ]+/g, "");
  if (s.length % 4 === 0) {
    if (s.endsWith("==")) s = s.slice(0, -2);
    else if (s.endsWith("=")) s = s.slice(0, -1);
  }
  if (s.length % 4 === 1 || /[^A-Za-z0-9+/]/.test(s)) return null;
  const binary = Buffer.from(s, "base64");
  return new Uint8Array(binary);
}
function fromURLRecord(record) {
  if (!record || record.scheme !== "data") return null;
  // Query text belongs to the data. A fragment never does. Split before
  // percent decoding, since a percent-encoded comma is ordinary content.
  const text = serializeURL(record, true);
  const comma = text.indexOf(",", 5);
  if (comma < 0) return null;
  let start = 5,
    end = comma;
  while (start < end && whitespace(text.charCodeAt(start))) start++;
  while (end > start && whitespace(text.charCodeAt(end - 1))) end--;
  let body = percentDecodeString(text.slice(comma + 1));
  if (end - start >= 7 && text.slice(end - 6, end).toLowerCase() === "base64") {
    let stop = end - 6;
    while (stop > start && text[stop - 1] === " ") stop--;
    if (stop > start && text[stop - 1] === ";") {
      body = forgiving(body);
      if (!body) return null;
      end = stop - 1;
    }
  }
  return { mimeType: media(text.slice(start, end)), body };
}
function parseDataURL(input) {
  return fromURLRecord(parseURL(input));
}
parseDataURL.fromURLRecord = fromURLRecord;
module.exports = parseDataURL;
