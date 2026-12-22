"use strict";
const { enabled, codes, paint } = require("./styles.cjs");
const $ = { enabled: enabled() };
exports.$ = $;
for (const [name, style] of Object.entries(codes)) {
  exports[name] = (value) =>
    value == null || !$.enabled ? value : paint(style, "" + value);
}
