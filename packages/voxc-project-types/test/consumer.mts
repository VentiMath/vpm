import type { Program } from "@oxc-project/types";
import { parseAst, parseAstAsync } from "rolldown/parseAst";
import { parseSync, type VisitorObject } from "rolldown/utils";
import type { RolldownOptions } from "rolldown";

const input = 'import { score } from "./scores"; export default score';
const program: Program = parseAst(input);
const parsed: Program = parseSync("entry.tsx", input).program;
const later: Promise<Program> = parseAstAsync(input);
const assets = new Set<string>();
for (const node of program.body) {
  if (node.type === "ImportDeclaration") {
    assets.add(node.source.value);
    for (const specifier of node.specifiers) assets.add(specifier.local.name);
  }
}
export const build: RolldownOptions = {
  moduleTypes: { ".js": "jsx" },
  onwarn(warning, warn) {
    if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
  },
  plugins: [
    {
      name: "inspect",
      transform(code) {
        const tree: Program = this.parse(code);
        if (!tree.body.length) return null;
        return { code, map: null };
      },
    },
  ],
};
export const visit: VisitorObject = {
  Program(root) {
    root.body.forEach((s) => s.start.toFixed());
  },
  Identifier(id) {
    assets.add(id.name);
  },
  ImportExpression(dynamic) {
    const node = dynamic.source;
    if (node.type === "Literal" && typeof node.value === "string")
      assets.add(node.value);
  },
  "JSXOpeningElement:exit"(tag) {
    if (tag.name.type === "JSXIdentifier") assets.add(tag.name.name);
    for (const attr of tag.attributes) {
      if (attr.type === "JSXAttribute" && attr.name.type === "JSXIdentifier")
        assets.add(attr.name.name);
    }
  },
  TSTypeReference(ref) {
    if (ref.typeName.type === "Identifier") assets.add(ref.typeName.name);
  },
  CallExpression(call) {
    if (call.callee.type === "Identifier") assets.add(call.callee.name);
    // @ts-expect-error A call does not always target a named identifier.
    call.callee.name.toUpperCase();
  },
  ReturnStatement(node) {
    // @ts-expect-error A return may have no argument.
    node.argument.start.toFixed();
  },
};
const text = {
  type: "JSXText",
  start: 0,
  end: 2,
  raw: "hi",
  value: "hi",
} as const;
// @ts-expect-error Only statements belong at the program root.
program.body.push(text);
// @ts-expect-error A module name must be a string.
visit.ImportDeclaration = (node) => assets.add(node.source.value.toFixed());
