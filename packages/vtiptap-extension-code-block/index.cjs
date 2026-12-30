"use strict";
const create = require("./node.cjs");
const CodeBlock = create(require("@tiptap/core"), require("@tiptap/pm/state"));
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeBlock = CodeBlock;
exports.default = CodeBlock;
exports.backtickInputRegex = create.backtickInputRegex;
exports.tildeInputRegex = create.tildeInputRegex;
