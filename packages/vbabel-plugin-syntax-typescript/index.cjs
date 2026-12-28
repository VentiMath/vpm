"use strict";
const { declare } = require("vbabel-helper-plugin-utils");

function syntax(api, { isTSX, disallowAmbiguousJSXLike, dts }) {
  api.assertVersion("^7.0.0-0 || ^8.0.0-0");

  function configure(_options, { plugins }) {
    // Babel takes the first options for each syntax. Fold that entry into
    // a new tuple so file-specific settings take effect even on a second pass.
    let previous,
      rest = false,
      fields = false,
      kept = 0;
    for (let i = 0; i < plugins.length; i++) {
      const flag = plugins[i];
      const name = typeof flag === "string" ? flag : flag[0];
      switch (name) {
        case "jsx":
        case "flow":
          continue;
        case "typescript":
          previous ??= typeof flag === "string" ? {} : (flag[1] ?? {});
          continue;
        case "objectRestSpread":
          if (rest) continue;
          rest = true;
          break;
        case "classProperties":
          if (fields) continue;
          fields = true;
      }
      if (kept !== i) plugins[kept] = flag;
      kept++;
    }
    if (kept !== plugins.length) plugins.length = kept;
    if (!rest) plugins.push("objectRestSpread");
    if (!fields) plugins.push("classProperties");
    if (isTSX) plugins.push("jsx");
    const options =
      previous === undefined
        ? { disallowAmbiguousJSXLike, dts }
        : {
            ...previous,
            disallowAmbiguousJSXLike:
              disallowAmbiguousJSXLike ?? previous.disallowAmbiguousJSXLike,
            dts: dts ?? previous.dts,
          };
    plugins.push(["typescript", options]);
  }
  return { name: "syntax-typescript", manipulateOptions: configure };
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare(syntax);
