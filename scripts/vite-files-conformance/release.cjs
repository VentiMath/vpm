"use strict";

const {
  releases,
} = require("../release-verification/2026-12-31-tailwind.json");
const sourceMap = releases
  .find((r) => r.tag === "vtailwindcss-vite-4.3.5")
  .helpers.find((h) => h.package === "vsource-map-js");

// Vite, Rolldown and Lightning CSS import their own dependency names.
// Private helpers, including vfdir, are pinned in the calling tarballs.
module.exports = {
  names: [
    "vpostcss",
    "vpicomatch",
    "vtinyglobby",
    "vfdir",
    "vminimatch",
    "vbrace-expansion",
    "vbalanced-match",
    "vrolldown-pluginutils",
    "vdetect-libc",
  ],
  direct: [],
  overrides: {
    postcss: "vpostcss",
    picomatch: "vpicomatch",
    tinyglobby: "vtinyglobby",
    "@rolldown/pluginutils": "vrolldown-pluginutils",
    "detect-libc": "vdetect-libc",
  },
  externalPins: { "vsource-map-js": sourceMap.url },
  host: { vite: "8.4.6", rolldown: "1.6.0", lightningcss: "1.33.0" },
  fixture: "vite-files",
};
