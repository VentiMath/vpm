"use strict";
const { history, undo, redo } = require("@tiptap/pm/history");
const { Plugin, PluginKey } = require("@tiptap/pm/state");
const { dropCursor } = require("@tiptap/pm/dropcursor");
const { gapCursor } = require("@tiptap/pm/gapcursor");
module.exports = require("./services.cjs")(require("@tiptap/core"), {
  history,
  undo,
  redo,
  Plugin,
  PluginKey,
  dropCursor,
  gapCursor,
});
