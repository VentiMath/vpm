import table = require("velectron-to-chromium/versions");
import pkg = require("velectron-to-chromium");
const version: string | undefined = table["40.0"];
const lines: typeof table = pkg.versions;
// @ts-expect-error An arbitrary build may be missing.
const known: string = table["141.0"];
