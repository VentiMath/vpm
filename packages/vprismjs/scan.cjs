"use strict";
// The renderer owns all token names. Source text is only ever a leaf.
class Token {
  constructor(names, content) {
    const end = names.indexOf(" ");
    this.type = end < 0 ? names : names.slice(0, end);
    this.content = content;
    this.alias = end < 0 ? undefined : names.slice(end + 1);
  }
}
const t = (name, value) => new Token(name, value),
  punct = (s) => t("punctuation", s);
const words = (s) => new Set(s.split(" "));
const js = words(
  "as async await break case catch class const continue debugger default delete do else enum export extends finally for from function get if implements import in instanceof interface let new null of package private protected public return set static super switch this throw try typeof undefined var void while with yield",
);
const ts = words(
  "abstract asserts declare infer is keyof module namespace readonly require type unique satisfies override",
);
const typeWords = words(
  "any boolean number object string symbol never unknown bigint Array Function Promise",
);
const commands = words(
  "awk bash cat chmod cp curl cut date dirname env find git grep head install kill ln ls make mkdir mv node npm printf pwd rm sed sh sleep sort tail tar tee test touch tr uname unset wget which xargs yarn",
);
const builtins = words(
  "cd echo exit export local read return set shift source test unset",
);
const op =
  />>>=?|<<=?|>>=?|\*\*=?|\+\+|--|&&=?|\|\|=?|\?\?=?|\?\.|\.\.\.|[!=]==?|=>|[-+*/%&|^<>=]=?|[!~?:]/y;
const num =
  /(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d+)(?:[eE][+-]?\d[\d_]*)?)n?/y;
const ident = /[A-Za-z_$][\w$]*/y;
const space = /\s+/y;
const entity = /&(?:#[0-9]+|#x[\da-f]+|[a-z][\da-z]+);/iy;
function diff(s) {
  const out = [];
  let last, group;
  for (const [line] of s.matchAll(/[^\n]*\n|[^\n]+$/g)) {
    const kind = {
      "+": "inserted",
      "-": "deleted",
      " ": "unchanged",
      "!": "diff",
    }[line[0]];
    if (
      line.startsWith("@@") ||
      line.startsWith("+++ ") ||
      line.startsWith("--- ")
    ) {
      out.push(t("coord", line));
      last = null;
      continue;
    }
    if (!kind) {
      out.push(line);
      last = null;
      continue;
    }
    if (last !== kind) {
      last = kind;
      group = [];
      out.push(
        t(
          kind + (line[0] === "+" || line[0] === "-" ? "-sign " + kind : ""),
          group,
        ),
      );
    }
    group.push(t("prefix " + kind, line[0]), t("line", line.slice(1)));
  }
  return out;
}
// One forward cursor, shared by tags, templates and nested expressions.
// On incomplete input preserve every character and stop at end of source.
function scan(source, language) {
  if (language === "diff") return diff(source);
  const json = language === "json",
    shell = language === "bash",
    markup = language === "markup",
    css = language === "css",
    typed = language === "typescript" || language === "tsx",
    jsx = language === "jsx" || language === "tsx";
  const n = source.length;
  let i = 0;
  function read(pattern) {
    pattern.lastIndex = i;
    const match = pattern.exec(source);
    if (!match) return "";
    i = pattern.lastIndex;
    return match[0];
  }
  function peek(pattern) {
    pattern.lastIndex = i;
    return pattern.test(source);
  }
  function through(marker) {
    const start = i;
    const end = source.indexOf(marker, i);
    i = end < 0 ? n : end + marker.length;
    return source.slice(start, i);
  }
  function quoted() {
    const start = i,
      delim = source[i++];
    while (i < n) {
      let c = source[i++];
      if (c === delim) break;
      if (c === "\\") i = Math.min(i + 1, n);
      else if (c === "\n" && !shell) {
        i--;
        break;
      }
    }
    return source.slice(start, i);
  }
  function template(depth) {
    const marker = () => t("template-punctuation string", source[i++]);
    const parts = [marker()];
    let start = i;
    while (i < n) {
      if (source[i] === "\\") {
        i = Math.min(n, i + 2);
        continue;
      }
      if (source.charCodeAt(i) === 96 || source.startsWith("$" + "{", i)) {
        if (i > start) parts.push(t("string", source.slice(start, i)));
        if (source.charCodeAt(i) === 96) {
          parts.push(marker());
          return t("template-string", parts);
        }
        const name = "interpolation-punctuation punctuation",
          items = [t(name, source.slice(i, i + 2))];
        i += 2;
        for (const tok of code(depth + 1, "}")) items.push(tok);
        if (source[i] === "}") items.push(t(name, source[i++]));
        parts.push(t("interpolation", items));
        start = i;
      } else i++;
    }
    if (i > start) parts.push(t("string", source.slice(start, i)));
    return t("template-string", parts);
  }
  function tag(depth) {
    const close = source[i + 1] === "/";
    const open = close ? "</" : "<";
    i += open.length;
    const name = read(/[\w.:$-]+/y);
    const tokens = [
      t("tag", [
        punct(open),
        jsx && /^[A-Z]/.test(name) ? t("class-name", name) : name,
      ]),
    ];
    let single = false;
    while (i < n) {
      const blank = read(space);
      if (blank) {
        tokens.push(blank);
        continue;
      }
      const stop = read(/\/?>/y);
      if (stop) {
        tokens.push(punct(stop));
        single = stop === "/>";
        break;
      }
      const attr = read(/[^\s>="/'{}<]+/y);
      if (attr) tokens.push(t("attr-name", attr));
      const eq = read(/\s*=\s*/y);
      if (jsx && source[i] === "{") {
        const value = eq ? [t("script-punctuation punctuation", eq)] : [];
        value.push(punct(source[i++]));
        for (const tok of code(depth + 1, "}")) value.push(tok);
        if (source[i] === "}") value.push(punct(source[i++]));
        tokens.push(t(eq ? "script language-javascript" : "spread", value));
        continue;
      }
      if (eq) {
        const value = [t("punctuation attr-equals", eq)],
          q = source[i];
        if (q === "'" || q === '"') {
          const str = quoted();
          value.push(punct(q));
          const closed = str.length > 1 && str.endsWith(q);
          const inner = str.slice(1, closed ? -1 : undefined);
          for (const fragment of inner.split(
            /(&(?:#[0-9]+|#x[\da-f]+|[a-z][\da-z]+);)/i,
          )) {
            if (fragment)
              value.push(
                fragment.startsWith("&") &&
                  /^&(?:#[0-9]+|#x[\da-f]+|[a-z][\da-z]+);$/i.test(fragment)
                  ? t(
                      fragment[1] === "#" ? "entity" : "entity named-entity",
                      fragment,
                    )
                  : fragment,
              );
          }
          if (closed) value.push(punct(q));
        } else value.push(read(/[^\s>]+/y));
        tokens.push(t("attr-value", value));
        continue;
      }
      if (!attr) tokens.push(source[i++]);
    }
    return [t("tag", tokens), single ? 0 : close ? -1 : 1];
  }
  function code(depth, until) {
    const out = [];
    let previous = "",
      before = "",
      balance = 0,
      tags = 0;
    if (depth >= 48) {
      const tail = source.slice(i);
      i = n;
      return [tail];
    }
    while (i < n) {
      const c = source[i];
      if (c === until && !balance) break;
      if ((jsx || markup) && c === "<" && source.startsWith("<!--", i)) {
        out.push(t("comment", through("-->")));
        continue;
      }
      if ((markup || jsx) && c === "<" && peek(/<\/?(?:[a-zA-Z_$]|>)/y)) {
        const [tok, delta] = tag(depth);
        out.push(tok);
        tags = Math.max(0, tags + delta);
        previous = ">";
        continue;
      }
      if (markup || tags) {
        if (!markup && c === "{") {
          out.push(punct(source[i++]));
          for (const tok of code(depth + 1, "}")) out.push(tok);
          if (source[i] === "}") out.push(punct(source[i++]));
        } else {
          const ent = read(entity);
          if (ent)
            out.push(t(ent[1] === "#" ? "entity" : "entity named-entity", ent));
          else {
            const text = read(markup ? /[^<&]+/y : /[^<&{]+/y) || source[i++];
            out.push(markup ? text : t("plain-text", text));
          }
        }
        continue;
      }
      const blank = read(space);
      if (blank) {
        out.push(blank);
        continue;
      }
      if (!shell && source.startsWith("/*", i)) {
        out.push(t("comment", through("*/")));
        continue;
      }
      if (
        (shell && c === "#") ||
        (!css && !shell && source.startsWith("//", i))
      ) {
        out.push(t("comment", read(/[^\n]+/y)));
        continue;
      }
      if (css) {
        const selector = read(/[^{};"'/:]+(?=\{)/y);
        if (selector) {
          const s = selector.trimEnd();
          out.push(t("selector", s));
          if (s.length !== selector.length) out.push(selector.slice(s.length));
          continue;
        }
        const prop = read(/[\w-]+(?=\s*:)/y);
        if (prop) {
          out.push(t("property", prop));
          continue;
        }
        if (c === "'" || c === '"') {
          out.push(t("string", quoted()));
          continue;
        }
        if ("{}():;,".includes(c)) out.push(punct(source[i++]));
        else out.push(read(/[^\s{}():;,"'/]+/y) || source[i++]);
        continue;
      }
      let token,
        raw,
        object = previous === "{" || previous === ",";
      if (c === '"' || (c === "'" && !json)) {
        raw = quoted();
        token = t(
          json && peek(/\s*:/y)
            ? "property"
            : !typed && !shell && object && peek(/\s*:/y)
              ? "string-property property"
              : "string",
          raw,
        );
      } else if (c.charCodeAt(0) === 96 && !json && !shell) {
        token = template(depth);
        raw = "string";
      } else if (shell) {
        raw = read(/\$(?:\{[\w]+\}|\w+)/y);
        if (raw)
          token = t(
            /^\$[A-Z_]+$/.test(raw) ? "environment constant" : "variable",
            raw,
          );
        else if ((raw = read(/&&|\|\||[|;><=]/y))) token = t("operator", raw);
        else {
          raw = read(/[\w./:-]+/y) || source[i++];
          token =
            raw === "false" || raw === "true"
              ? t("boolean", raw)
              : builtins.has(raw)
                ? t("builtin class-name", raw)
                : commands.has(raw)
                  ? t("function", raw)
                  : /^\d+$/.test(raw)
                    ? t("number", raw)
                    : peek(/=/y)
                      ? t("assign-left variable", raw)
                      : raw;
        }
      } else if ((raw = read(ident))) {
        let kind;
        if (raw === "true" || raw === "false") kind = "boolean";
        else if (json) {
          if (raw === "null") kind = "null keyword";
        } else if (
          peek(
            /\s*[:=]\s*(?:async\s+)?(?:function\b|(?:\([^()]*\)|[\w$]+)\s*=>)/y,
          )
        )
          kind = "function-variable function";
        else if (
          !typed &&
          (object ||
            !previous ||
            ["const", "var", "let", ";"].includes(previous)) &&
          !js.has(raw) &&
          !/^[A-Z][A-Z_\d]*$/.test(raw) &&
          peek(/\s*:(?!:)/y)
        )
          kind = "literal-property property";
        else if (
          ["class", "extends", "new", "instanceof"].includes(previous) ||
          (typed && ["interface", "type", "implements"].includes(previous))
        )
          kind = "class-name";
        else if (
          previous !== "." &&
          previous !== "?." &&
          (js.has(raw) || (typed && ts.has(raw))) &&
          ((typed && raw === "as") ||
            !["get", "set", "from", "of", "as"].includes(raw) ||
            peek(/\s+[\w$'"]/y))
        )
          kind = "keyword";
        else if (typed && typeWords.has(raw)) kind = "builtin";
        else if (peek(/\s*\(/y)) kind = "function";
        else if (!typed && peek(/\s*=>/y)) kind = "parameter";
        else if (/^[A-Z][A-Z_\d]*$/.test(raw)) kind = "constant";
        token = kind
          ? t(
              kind,
              kind === "class-name" && typed && /^[A-Z][A-Z_\d]*$/.test(raw)
                ? [t("constant", raw)]
                : raw,
            )
          : raw;
      } else if ((raw = read(json ? /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y : num)))
        token = t("number", raw);
      else if ((raw = read(json ? /:/y : op))) token = t("operator", raw);
      else {
        raw = source[i++];
        if (
          c === "(" &&
          !typed &&
          !json &&
          (before === "function" ||
            previous === "function" ||
            peek(/[^()]*\)\s*=>/y))
        ) {
          out.push(punct(c));
          const inside = code(depth + 1, ")");
          if (inside.length) out.push(t("parameter", inside));
          if (source[i] === ")") out.push(punct(source[i++]));
          previous = ")";
          continue;
        }
        if ((c === "{" && until === "}") || (c === "(" && until === ")"))
          balance++;
        if (c === until) balance--;
        token = (json ? "{}[]," : "{}[](),.;").includes(c) ? punct(raw) : raw;
      }
      out.push(token);
      before = previous;
      previous = raw;
    }
    return out;
  }
  return code(0);
}
module.exports = { Token, scan };
