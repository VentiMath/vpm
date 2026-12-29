"use strict";
const { decodeHTML, decodeHTMLAttribute } = require("ventities");
const lower = (s) =>
  !/[A-Z]/.test(s) ? s : s.replace(/[A-Z]/g, (c) => c.toLowerCase());
const space = (c) =>
  c === " " || c === "\r" || c === "\n" || c === "\t" || c === "\f";
const clean = (s) =>
  !/[\r\0]/.test(s) ? s : s.replace(/\r\n?/g, "\n").replace(/\0/g, "\uFFFD");
function reader(input) {
  let i = 0;
  const n = input.length;
  const spaces = () => {
    while (space(input[i])) i++;
  };
  function token(kind, data, start) {
    return { kind, data, start, end: i };
  }
  function until(end) {
    const start = i,
      at = input.indexOf(end, i);
    i = at < 0 ? n : at + end.length;
    return clean(input.slice(start, at < 0 ? n : at));
  }
  // The tree builder selects the text state, including fragment contexts.
  function read(rawTag, foreign) {
    const start = i;
    if (i >= n) return null;
    if (rawTag) {
      const close = new RegExp("</" + rawTag + "(?=[\\t\\r\\f\\n />])", "ig");
      close.lastIndex = i;
      const match = rawTag !== "plaintext" && close.exec(input);
      const stop = match ? match.index : n;
      if (stop > i) {
        i = stop;
        const s = clean(input.slice(start, i));
        return token(
          "text",
          rawTag === "textarea" || rawTag === "title" ? decodeHTML(s) : s,
          start,
        );
      }
    }
    if (input[i] !== "<" || !/[A-Za-z!?/]/.test(input[i + 1] || "")) {
      const next = input.indexOf("<", i + 1);
      i = next < 0 ? n : next;
      let value = input
        .slice(start, i)
        .replace(/\r\n?/g, "\n")
        .replace(/\0/g, foreign ? "\uFFFD" : "");
      if (value.includes("&")) value = decodeHTML(value);
      return token("text", value, start);
    }
    i++;
    if (input.startsWith("!--", i)) {
      i += 3;
      if (input[i] === ">" || input.startsWith("->", i)) {
        i += input[i] === ">" ? 1 : 2;
        return token("comment", "", start);
      }
      const re = /--!?>/g;
      re.lastIndex = i;
      const m = re.exec(input),
        value = clean(input.slice(i, m?.index ?? n));
      i = m ? re.lastIndex : n;
      return token("comment", value, start);
    }
    if (input[i] === "!" || input[i] === "?") {
      if (foreign && input.startsWith("![CDATA[", i)) {
        i += 8;
        return token("text", until("]]>"), start);
      }
      if (input.slice(i, i + 8).toLowerCase() === "!doctype") {
        i += 8;
        const s = until(">").trim();
        if (/^html$/i.test(s))
          return token(
            "doctype",
            { name: "html", publicId: "", systemId: "" },
            start,
          );
        const name = lower(s.split(/[\t\n\f ]/, 1)[0]);
        const values = Array.from(
          s.matchAll(/"([^"]*)"|'([^']*)'/g),
          (m) => m[1] ?? m[2],
        );
        const pub = /^\S+\s+public/i.test(s);
        return token(
          "doctype",
          {
            name,
            publicId: pub ? values[0] || "" : "",
            systemId: values[pub ? 1 : 0] || "",
          },
          start,
        );
      }
      if (input[i] === "!") i++;
      return token("comment", until(">"), start);
    }
    const end = input[i] === "/";
    if (end) {
      i++;
      if (i === n) return token("text", "</", start);
      if (input[i] === ">") {
        i++;
        return token("skip", "", start);
      }
      if (!/[a-zA-Z]/.test(input[i]))
        return token("comment", until(">"), start);
    }
    const first = i;
    while (i < n && !space(input[i]) && input[i] !== "/" && input[i] !== ">")
      i++;
    const tag = lower(clean(input.slice(first, i))),
      attrs = [];
    let slash = false,
      seen;
    while (i < n) {
      spaces();
      if (input[i] === ">") {
        i++;
        return {
          kind: end ? "end" : "start",
          tag,
          attrs,
          slash,
          start,
          end: i,
        };
      }
      if (input[i] === "/") {
        i++;
        slash = input[i] === ">";
        continue;
      }
      if (i >= n) break;
      const from = i++;
      while (
        i < n &&
        !space(input[i]) &&
        input[i] !== "=" &&
        input[i] !== "/" &&
        input[i] !== ">"
      )
        i++;
      const name = lower(clean(input.slice(from, i)));
      const nameEnd = i;
      spaces();
      let value = "",
        to = nameEnd;
      if (input[i] === "=") {
        i++;
        spaces();
        const q = input[i];
        if (q === '"' || q === "'") {
          i++;
          value = until(q);
        } else {
          const p = i;
          while (i < n && !space(input[i]) && input[i] !== ">") i++;
          value = clean(input.slice(p, i));
        }
        to = i;
        if (value.includes("&")) value = decodeHTMLAttribute(value);
      }
      seen ??= new Set();
      if (!seen.has(name)) {
        seen.add(name);
        attrs.push({ name, value, from, to });
      }
    }
    return null;
  }
  return read;
}
module.exports = { reader, lower };
