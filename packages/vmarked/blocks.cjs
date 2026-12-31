"use strict";
const { inline, address, reference } = require("./inline.cjs");
const atx = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|$)/;
const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const list = /^( {0,3})([-*+]|\d{1,9}[.)])(?: +|$)(.*)$/;
const rule = /^ {0,3}(?:\*(?: *\*){2,}|-(?: *-){2,}|_(?: *_){2,}) *$/;
const quote = /^ {0,3}> ?/;
const html =
  /^ {0,3}<(?:!--|\/?(?:address|article|aside|blockquote|details|div|dl|dt|dd|footer|h[1-6]|header|hr|li|main|nav|ol|p|pre|script|section|style|summary|table|tbody|td|th|tr|ul)(?:[\s/>]|$))/i;
const blank = (s) => !s.trim();
// A reference title may occupy the next physical line. Only consume it
// if a single delimited title accounts for the entire line.
function continuedTitle(line) {
  const text = line.trim();
  const opener = text[0];
  if (opener !== '"' && opener !== "'" && opener !== "(") return;
  const end = opener === "(" ? ")" : opener;
  for (let i = 1; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === end) {
      if (i !== text.length - 1) return;
      return text.slice(1, i).replace(/\\([!-/:-@[-`{-~])/g, "$1");
    }
  }
}
function cells(line) {
  const parts = [];
  let from = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "\\") {
      i++;
      continue;
    }
    if (line[i] === "|") {
      parts.push(line.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(line.slice(from));
  if (!parts[0].trim()) parts.shift();
  if (parts.length && !parts.at(-1).trim()) parts.pop();
  return parts.map((x) => x.trim().replace(/\\\|/g, "|"));
}
function divides(line) {
  if (!line || !line.includes("-") || !/^[\s|:-]+$/.test(line)) return;
  const cols = cells(line);
  if (cols.length && cols.every((c) => /^:?-+:?$/.test(c)))
    return cols.map((c) =>
      c.startsWith(":")
        ? c.endsWith(":")
          ? "center"
          : "left"
        : c.endsWith(":")
          ? "right"
          : null,
    );
}
function interrupt(s) {
  return (
    blank(s) ||
    atx.test(s) ||
    quote.test(s) ||
    list.test(s) ||
    fence.test(s) ||
    rule.test(s) ||
    html.test(s)
  );
}
class Lexer {
  constructor(options = {}) {
    this.options = { gfm: true, ...options };
    this.tokens = [];
    this.tokens.links = Object.create(null);
    this.inlineQueue = [];
  }
  lex(src) {
    this.blockTokens(
      src.replace(/\r\n?/g, "\n").replace(/\t/g, "    "),
      this.tokens,
    );
    for (const item of this.inlineQueue)
      this.inlineTokens(item.src, item.tokens);
    this.inlineQueue.length = 0;
    return this.tokens;
  }
  inlineTokens(src, tokens = []) {
    return inline(src, tokens, this.tokens.links, this.options);
  }
  queue(src) {
    const tokens = [];
    this.inlineQueue.push({ src, tokens });
    return { text: src, tokens };
  }
  blockTokens(src, out = this.tokens, depth = 0) {
    if (depth > 64) throw new RangeError("Block nesting exceeds 64 levels");
    const lines = src.split("\n");
    let row = 0;
    while (row < lines.length) {
      const start = row;
      const line = lines[row++];
      if (blank(line)) continue;
      if (line.startsWith("    ")) {
        while (
          row < lines.length &&
          (lines[row].startsWith("    ") || blank(lines[row]))
        )
          row++;
        out.push({
          type: "code",
          text: lines
            .slice(start, row)
            .map((s) => s.slice(4))
            .join("\n")
            .replace(/\n+$/, ""),
        });
        continue;
      }
      const opened = fence.exec(line);
      if (opened) {
        const marker = opened[1],
          pad = line.indexOf(marker);
        const body = [];
        while (row < lines.length) {
          const s = lines[row++],
            end = s.trim();
          if (
            s.indexOf(marker) <= 3 &&
            end.startsWith(marker) &&
            [...end].every((c) => c === marker[0])
          )
            break;
          body.push(pad && s.startsWith(" ".repeat(pad)) ? s.slice(pad) : s);
        }
        out.push({
          type: "code",
          lang: opened[2].trim(),
          text: body.join("\n"),
        });
        continue;
      }
      const head = atx.exec(line);
      if (head) {
        const title = (head[2] || "").replace(/(?:^|\s)#+\s*$/, "").trim();
        out.push({
          type: "heading",
          depth: head[1].length,
          ...this.queue(title),
        });
        continue;
      }
      if (rule.test(line)) {
        out.push({ type: "hr" });
        continue;
      }
      if (quote.test(line)) {
        while (
          row < lines.length &&
          (quote.test(lines[row]) || !interrupt(lines[row]))
        )
          row++;
        const body = lines
          .slice(start, row)
          .map((s) => s.replace(quote, ""))
          .join("\n");
        out.push({
          type: "blockquote",
          tokens: this.blockTokens(body, [], depth + 1),
        });
        continue;
      }
      const first = list.exec(line);
      if (first) {
        const marker = first[2].at(-1),
          indent = first[1].length;
        const block = {
          type: "list",
          ordered: first[2].length > 1,
          start: parseInt(first[2], 10),
          items: [],
          loose: false,
        };
        row = start;
        while (row < lines.length) {
          const item = list.exec(lines[row]);
          if (
            !item ||
            item[1].length !== indent ||
            item[2].at(-1) !== marker ||
            rule.test(lines[row])
          )
            break;
          const width = lines[row++].length - item[3].length;
          const task = this.options.gfm && /^\[([ xX])\] +/.exec(item[3]);
          const body = [item[3].slice(task ? task[0].length : 0)];
          let gap = false;
          while (row < lines.length) {
            const s = lines[row];
            if (blank(s)) {
              gap = true;
              row++;
              continue;
            }
            const indented = s.startsWith(" ".repeat(width));
            if (!indented && (gap || interrupt(s))) break;
            if (gap) {
              body.push("");
              block.loose = true;
              gap = false;
            }
            body.push(indented ? s.slice(width) : s);
            row++;
          }
          if (gap && row < lines.length && list.test(lines[row]))
            block.loose = true;
          block.items.push({
            task: !!task,
            checked: !!task && task[1] !== " ",
            tokens: this.blockTokens(body.join("\n"), [], depth + 1),
          });
        }
        out.push(block);
        continue;
      }
      if (html.test(line) || /^ {0,3}<\/?[a-z][\w:-]*\/?> *$/i.test(line)) {
        const multi = /^ *<(pre|script|style)\b/i.exec(line);
        const stop = multi
          ? "</" + multi[1].toLowerCase() + ">"
          : line.trimStart().startsWith("<!--")
            ? "-->"
            : null;
        if (stop) {
          while (
            row < lines.length &&
            !lines[row - 1].toLowerCase().includes(stop)
          )
            row++;
        } else while (row < lines.length && !blank(lines[row])) row++;
        while (row < lines.length && blank(lines[row])) row++;
        out.push({
          type: "html",
          text:
            lines.slice(start, row).join("\n") +
            (row < lines.length ? "\n" : ""),
        });
        continue;
      }
      const def = /^ {0,3}\[([^\]]+)\]:\s*(.+)$/.exec(line);
      if (def) {
        const value = address(def[2]);
        if (value) {
          if (value.title === undefined && row < lines.length) {
            const title = continuedTitle(lines[row]);
            if (title !== undefined) {
              value.title = title;
              row++;
            }
          }
          this.tokens.links[reference(def[1])] ??= value;
          continue;
        }
      }
      const align =
        this.options.gfm && line.includes("|") && divides(lines[row]);
      if (align) {
        const header = cells(line);
        if (header.length === align.length) {
          row++;
          const rows = [];
          while (row < lines.length && !interrupt(lines[row])) {
            const fields = cells(lines[row++]);
            rows.push(align.map((_, i) => this.queue(fields[i] || "")));
          }
          out.push({
            type: "table",
            align,
            header: header.map((s) => this.queue(s)),
            rows,
          });
          continue;
        }
      }
      let level;
      while (row < lines.length) {
        const underline = /^ {0,3}(=+|-+) *$/.exec(lines[row]);
        if (underline) {
          level = underline[1][0] === "=" ? 1 : 2;
          break;
        }
        if (
          interrupt(lines[row]) &&
          !/^ {0,3}(?!1[.)])\d{1,9}[.)] +/.test(lines[row])
        )
          break;
        row++;
      }
      const content = lines.slice(start, row).join("\n");
      out.push({
        type: level ? "heading" : "paragraph",
        depth: level,
        ...this.queue(content),
      });
      if (level) row++;
    }
    return out;
  }
}
module.exports = Lexer;
