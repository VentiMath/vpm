"use strict";
const create = require("./kit.cjs");
const { Extension } = require("@tiptap/core");
const { Bold } = require("vtiptap-extension-bold");
const { Blockquote } = require("vtiptap-extension-blockquote");
const {
  BulletList,
  ListItem,
  ListKeymap,
  OrderedList,
} = require("@tiptap/extension-list");
const { Code } = require("vtiptap-extension-code");
const { CodeBlock } = require("vtiptap-extension-code-block");
const { Document } = require("@tiptap/extension-document");
const {
  Dropcursor,
  Gapcursor,
  UndoRedo,
  TrailingNode,
} = require("@tiptap/extensions");
const { HardBreak } = require("vtiptap-extension-hard-break");
const { Heading } = require("vtiptap-extension-heading");
const { HorizontalRule } = require("vtiptap-extension-horizontal-rule");
const { Italic } = require("vtiptap-extension-italic");
const { Link } = require("vtiptap-extension-link");
const { Paragraph } = require("vtiptap-extension-paragraph");
const { Strike } = require("vtiptap-extension-strike");
const { Text } = require("@tiptap/extension-text");
const { Underline } = require("vtiptap-extension-underline");
const StarterKit = create(Extension, {
  Bold,
  Blockquote,
  BulletList,
  Code,
  CodeBlock,
  Document,
  Dropcursor,
  Gapcursor,
  HardBreak,
  Heading,
  UndoRedo,
  HorizontalRule,
  Italic,
  ListItem,
  ListKeymap,
  Link,
  OrderedList,
  Paragraph,
  Strike,
  Text,
  Underline,
  TrailingNode,
});
Object.defineProperty(exports, "__esModule", { value: true });
exports.StarterKit = exports.default = StarterKit;
