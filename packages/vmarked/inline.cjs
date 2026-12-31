"use strict";
const entities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
function escape(text, code = false) {
  return text.replace(
    code ? /[&<>"']/g : /[<>"']|&(?!(?:#\d+|#x[\da-f]+|\w+);)/gi,
    (c) => entities[c],
  );
}
function reference(key) {
  return key.trim().replace(/\s+/g, " ").toLowerCase();
}
function address(raw) {
  const parts = /^(?:<([^>\n]*)>|(\S+?))(?:\s+["'(]([^\n]*)["')])?$/.exec(
    raw.trim(),
  );
  if (!parts) return raw.trim() ? null : { href: "" };
  return {
    href: (parts[1] ?? parts[2]).replace(/\\([\\()])/g, "$1"),
    title: parts[3],
  };
}
// Skip escaped delimiters while pairing link labels and balanced destinations.
function pairs(text) {
  const ends = new Map(),
    brackets = [],
    parens = [];
  for (let i = 0; i < text.length; i++) {
    switch (text[i]) {
      case "\\":
        i++;
        break;
      case "[":
        brackets.push(i);
        break;
      case "(":
        parens.push(i);
        break;
      case "]":
        if (brackets.length) ends.set(brackets.pop(), i);
        break;
      case ")":
        if (parens.length) ends.set(parens.pop(), i);
        break;
    }
  }
  return ends;
}
function linkAt(text, start, ends, links) {
  const close = ends.get(start);
  if (close === undefined) return;
  const label = text.slice(start + 1, close);
  let end = close + 1;
  const after = ends.get(end);
  let dest;
  if (text[end] === "(" && after !== undefined) {
    dest = address(text.slice(end + 1, after));
    end = after + 1;
  } else {
    let key = label;
    if (text[end] === "[" && after !== undefined) {
      key = text.slice(end + 1, after) || key;
      end = after + 1;
    }
    dest = links[reference(key)];
  }
  if (dest) return { label, end, dest };
}
function url(text) {
  const m = /^(?:https?:\/\/|www\.)[^\s<>]+/i.exec(text);
  if (!m) return;
  let value = m[0].replace(/[!?.,:;*_'"]+$/, "");
  let balance = 0;
  for (const c of value) {
    if (c === "(") balance++;
    if (c === ")") balance--;
  }
  while (balance < 0 && value.endsWith(")")) {
    value = value.slice(0, -1);
    balance++;
  }
  return value;
}
function inline(text, out, links, options, depth = 0, inLink = false) {
  if (depth > 64) throw new RangeError("Inline nesting exceeds 64 levels");
  let offset = 0,
    plain = 0,
    ends;
  // Track only open runs. Delimiters inside consumed code and links never
  // participate. A three-character close can end two different spans.
  const open = [];
  function delimit(end) {
    const marker = text[offset],
      before = text[offset - 1],
      after = text[end];
    const insideWord =
      marker === "_" && /\w/.test(before || "") && /\w/.test(after || "");
    let remaining = end - offset;
    const canClose = !insideWord && before && !/\s/.test(before);
    const canOpen = !insideWord && after && !/\s/.test(after);
    if (offset > plain)
      out.push({ type: "text", text: text.slice(plain, offset) });
    if (canClose)
      while (remaining && open.length) {
        let k = open.length - 1;
        while (k >= 0 && open[k].marker !== marker) k--;
        if (k < 0) break;
        const left = open[k];
        const start = out[left.index];
        const size = Math.min(remaining, start.text.length, 2);
        if (marker === "~" && remaining !== start.text.length) break;
        const tokens = out.splice(left.index + 1);
        start.text = start.text.slice(size);
        remaining -= size;
        open.length = k + 1;
        if (!start.text) {
          out.pop();
          open.pop();
        }
        out.push({
          type: marker === "~" ? "del" : size === 2 ? "strong" : "em",
          tokens,
        });
      }
    if (remaining) {
      if (canOpen && remaining <= (marker === "~" ? 2 : 3)) {
        if (open.length >= 64)
          throw new RangeError("Inline nesting exceeds 64 levels");
        open.push({ marker, index: out.length });
      }
      out.push({ type: "text", text: marker.repeat(remaining) });
    }
    offset = plain = end;
  }
  const nested = (src, inside = inLink) =>
    inline(src, [], links, options, depth + 1, inside);
  function emit(end, type, value, extra) {
    if (offset > plain)
      out.push({ type: "text", text: text.slice(plain, offset) });
    out.push({ type, text: value, ...extra });
    plain = offset = end;
  }
  while (offset < text.length) {
    const c = text[offset],
      next = text[offset + 1];
    if (c === "\\") {
      if (next === "\n") {
        emit(offset + 2, "br");
        continue;
      }
      if (next && /[!-/:-@[-`{-~]/.test(next)) {
        emit(offset + 2, "text", next);
        continue;
      }
    }
    if (c === "\n") {
      let i = offset;
      while (i > plain && text[i - 1] === " ") i--;
      if (options.breaks || offset - i >= 2) {
        const end = offset + 1;
        offset = i;
        emit(end, "br");
        continue;
      }
    }
    if (c === "`") {
      let begin = offset + 1;
      while (text[begin] === "`") begin++;
      const delimiter = text.slice(offset, begin);
      let end = text.indexOf(delimiter, begin);
      while (end >= 0 && text[end + delimiter.length] === "`") {
        end += delimiter.length;
        while (text[end] === "`") end++;
        end = text.indexOf(delimiter, end);
      }
      if (end !== -1) {
        let value = text.slice(begin, end).replace(/\n/g, " ");
        if (value.startsWith(" ") && value.endsWith(" ") && value.trim())
          value = value.slice(1, -1);
        emit(end + delimiter.length, "codespan", value);
        continue;
      }
      offset = begin;
      continue;
    }
    if ((c === "[" && !inLink) || (c === "!" && next === "[")) {
      const image = c === "!";
      const hit = linkAt(
        text,
        offset + Number(image),
        (ends ??= pairs(text)),
        links,
      );
      if (hit) {
        emit(hit.end, image ? "image" : "link", hit.label, {
          ...hit.dest,
          tokens: image ? undefined : nested(hit.label, true),
        });
        continue;
      }
    }
    if (c === "<") {
      const tail = text.slice(offset);
      const auto =
        !inLink && /^<((?:https?:\/\/|mailto:)[^<>\s]+)>/i.exec(tail);
      if (auto) {
        emit(offset + auto[0].length, "link", auto[1], {
          href: escape(auto[1]),
        });
        continue;
      }
      const tag =
        /^(?:<!--[\s\S]*?-->|<\/?[a-z][\w:-]*(?:\s+[a-z_:][\w.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>)/i.exec(
          tail,
        );
      if (tag) {
        emit(offset + tag[0].length, "html", tag[0]);
        continue;
      }
    }
    if (
      !inLink &&
      options.gfm &&
      /[hHwW]/.test(c) &&
      (!offset || !/\w/.test(text[offset - 1]))
    ) {
      const found = url(text.slice(offset));
      if (found) {
        emit(offset + found.length, "link", found, {
          href: /^www\./i.test(found) ? "http://" + found : found,
        });
        continue;
      }
    }
    if (c === "*" || c === "_" || (c === "~" && options.gfm)) {
      let begin = offset + 1;
      while (text[begin] === c) begin++;
      delimit(begin);
      continue;
    }
    offset++;
  }
  if (plain < text.length) out.push({ type: "text", text: text.slice(plain) });
  return out;
}
module.exports = { escape, reference, address, inline };
