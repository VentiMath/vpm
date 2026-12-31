"use strict";
module.exports = require("./core.cjs")({
  model: require("vtiptap-pm/model"),
  state: require("vtiptap-pm/state"),
  view: require("vtiptap-pm/view"),
  cmd: require("vtiptap-pm/commands"),
  list: require("vtiptap-pm/schema-list"),
  keys: require("vtiptap-pm/keymap"),
  transform: require("vtiptap-pm/transform"),
});
