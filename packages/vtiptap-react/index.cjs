"use strict";
const core = require("@tiptap/core");
module.exports = { ...core, ...require("./binding.cjs")(core.Editor) };
