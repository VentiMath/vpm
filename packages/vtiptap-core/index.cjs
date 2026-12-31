"use strict";
module.exports = require("./core.cjs")({
  model: require("@tiptap/pm/model"),
  state: require("@tiptap/pm/state"),
  view: require("@tiptap/pm/view"),
  cmd: require("@tiptap/pm/commands"),
  list: require("@tiptap/pm/schema-list"),
  keys: require("@tiptap/pm/keymap"),
  transform: require("@tiptap/pm/transform"),
});
