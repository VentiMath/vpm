"use strict";
const { externalPins } = require("./mapping-pins.cjs");

// Vite imports the Node adapter through its own locked dependency. The
// site's only direct VPM imports are in vite.config and the CSS entry.
const peers = {
  tailwindcss: "4.3.5",
  lightningcss: "1.33.0",
  "@tailwindcss/oxide": "4.3.5",
  vite: "8.4.6",
};
module.exports = {
  names: [
    "vtailwindcss-vite", "vtailwindcss-node", "vtailwindcss-typography",
    "vmagic-string", "vremapping", "vsource-map-js",
  ],
  direct: ["vtailwindcss-vite", "vtailwindcss-typography"],
  peers,
  host: peers,
  fixture: "tailwind-build",
  consumerCheck: true,
  externalPins,
};
