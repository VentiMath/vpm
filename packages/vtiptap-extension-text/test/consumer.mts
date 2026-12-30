import node, { Text } from "vtiptap-extension-text";
import type { Extensions, Node } from "@tiptap/core";
const spec: Node = node;
const extensions: Extensions = [Text.configure({})];
const copy: Node = Text.extend({ group: "inline" });
