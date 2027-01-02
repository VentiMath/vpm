"use strict";
// Benchmark the site's modular App control before changing the install.
process.env.VPM_FIREBASE_APP_CONTROL = "0.14.9";
require("./compare.cjs");
