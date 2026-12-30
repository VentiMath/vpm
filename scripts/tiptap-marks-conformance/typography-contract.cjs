"use strict";
const { contract, fail } = require("./editor-host.cjs");
const prefix = [
  "",
  " ",
  "n",
  "2",
  "“",
  "‘",
  "(",
  "[",
  "{",
  "'",
  "<",
  "!",
  "-",
  "π",
  "\t",
  "\u00a0",
  "long word ",
];
const tokens = [
  "--",
  "-",
  "...",
  "..",
  "<-",
  "->",
  "(c)",
  "(C)",
  "(tm)",
  "(sm)",
  "(r)",
  '"',
  "'",
  "(TM)",
  "1/2",
  "1/2 ",
  "1/20 ",
  "1/4\t",
  "3/4 ",
  "+/-",
  "+-",
  "!=",
  "<<",
  ">>",
  "41x34",
  "1 x 2",
  "2X4",
  "0xF",
  "2  x 5",
  "10x 4",
  "x2",
  "^2",
  "^3",
  "^4",
];
function probe(load, ext, tier) {
  const records = [ext.name, Object.entries(ext.options).sort()];
  const configs = [
    {},
    {
      openDoubleQuote: "«",
      closeDoubleQuote: "»",
      emDash: false,
      multiplication: "·",
      oneQuarter: false,
    },
  ];
  if (tier === "current")
    configs.push({
      doubleQuotes: { rtl: { open: "[", close: "]" } },
      singleQuotes: { rtl: { open: "<", close: ">" } },
    });
  for (const cfg of configs) {
    const active = ext.configure(cfg);
    for (const textDirection of tier === "current" ? ["ltr", "rtl"] : ["ltr"]) {
      const rules = active.config.addInputRules.call({
        options: active.options,
        editor: { options: { textDirection } },
      });
      for (const pre of prefix)
        for (const token of tokens) {
          const text = pre + token;
          const record = [textDirection, text];
          for (const rule of rules) {
            const match = rule.find.exec(text);
            if (!match) continue;
            // Use the host's replacement handler. Only the last character is pending.
            const tr = {
              insertText(...a) {
                record.push(["insert", ...a]);
                return this;
              },
              delete(...a) {
                record.push(["delete", ...a]);
                return this;
              },
            };
            rule.handler({
              state: { tr },
              range: { from: match.index + 1, to: text.length },
              match,
            });
            break;
          }
          records.push(record);
        }
    }
  }
  return records;
}
contract("typography", "Typography", probe).catch(fail);
