"use strict";

// The editor applies the first matching rule. Put contextual opening
// quotes ahead of the corresponding closing-quote fallback. For a match
// with surrounding context, group 1 is the only part to replace.
const shortcuts = {
  emDash: ["--", "—"],
  ellipsis: ["...", "…"],
  openDoubleQuote: [/(?:^|[\s([<{"'‘“])(")$/, "“"],
  closeDoubleQuote: ['"', "”"],
  openSingleQuote: [/(?:^|[\s([<{"'‘“])(')$/, "‘"],
  closeSingleQuote: ["'", "’"],
  leftArrow: ["<-", "←"],
  rightArrow: ["->", "→"],
  copyright: ["(c)", "©"],
  trademark: ["(tm)", "™"],
  servicemark: ["(sm)", "℠"],
  registeredTrademark: ["(r)", "®"],
  oneHalf: [fraction("1/2"), "½"],
  plusMinus: ["+/-", "±"],
  notEqual: ["!=", "≠"],
  laquo: ["<<", "«"],
  raquo: [">>", "»"],
  // Do not restart a failed search inside the same run of digits.
  multiplication: [/(?<![0-9])[0-9]+\s?(x)\s?[0-9]+$/, "×"],
  superscriptTwo: ["^2", "²"],
  superscriptThree: ["^3", "³"],
  oneQuarter: [fraction("1/4"), "¼"],
  threeQuarters: [fraction("3/4"), "¾"],
};
function fraction(token) {
  return new RegExp("(?:^|\\s)(" + token + ")\\s$");
}

const entries = Object.entries(shortcuts).map(([key, [trigger, value]]) => {
  const find =
    typeof trigger === "string"
      ? new RegExp(trigger.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$")
      : trigger;
  return { key, find, value };
});
const defaults = Object.fromEntries(
  entries.map(({ key, value }) => [key, value]),
);

function direction(options, rtl) {
  if (!rtl && !options.singleQuotes?.rtl && !options.doubleQuotes?.rtl)
    return options;
  const single = options.singleQuotes?.rtl;
  const double = options.doubleQuotes?.rtl;
  return {
    ...options,
    openSingleQuote: single?.open ?? (rtl ? "’" : options.openSingleQuote),
    closeSingleQuote: single?.close ?? (rtl ? "‘" : options.closeSingleQuote),
    openDoubleQuote: double?.open ?? (rtl ? "”" : options.openDoubleQuote),
    closeDoubleQuote: double?.close ?? (rtl ? "“" : options.closeDoubleQuote),
  };
}

module.exports = function bind({ Extension, textInputRule }) {
  const factories = {};
  for (const { key, find, value } of entries) {
    factories[key] = (replace = value) => textInputRule({ find, replace });
  }
  const Typography = Extension.create({
    name: "typography",
    addOptions: () => ({ ...defaults }),
    addInputRules() {
      const options = direction(
        this.options,
        this.editor?.options?.textDirection === "rtl",
      );
      const rules = [];
      for (const { key, find } of entries) {
        const replace = options[key];
        if (replace !== false) rules.push(textInputRule({ find, replace }));
      }
      return rules;
    },
  });
  return { Typography, ...factories };
};
