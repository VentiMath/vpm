import { fork, find, walk } from "vcss-tree";
const sheet = fork({ properties: { custom: "<color>" } });
const value = sheet.parse("red", { context: "value" });
const m = sheet.lexer.matchProperty("custom", value);
find(value, (n) => n.type === "Identifier");
walk(value, () => walk.break);
