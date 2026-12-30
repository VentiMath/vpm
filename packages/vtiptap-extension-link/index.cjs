"use strict";
const api = require("./link.cjs");
const Link = api.bind(
  require("@tiptap/core"),
  require("@tiptap/pm/state").Plugin,
);
Object.defineProperty(exports, "__esModule", { value: true });
exports.Link = Link;
exports.default = Link;
exports.isAllowedUri = api.isAllowedUri;
exports.pasteRegex = api.pasteRegex;
