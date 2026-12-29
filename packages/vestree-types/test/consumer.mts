import {
  attachScopes,
  extractAssignedNames,
  createFilter,
  type AttachedScope,
} from "@rollup/pluginutils";
import type {
  BaseNode,
  Identifier,
  Pattern,
  Program,
  SourceLocation,
  ObjectPattern,
} from "estree";
const accept = createFilter("**/*.svg?react");
const loc: SourceLocation = {
  source: "button.svg",
  start: { line: 1, column: 0 },
  end: { line: 1, column: 4 },
};
const icon: Identifier = {
  type: "Identifier",
  name: "Icon",
  loc,
  range: [0, 4],
  leadingComments: [{ type: "Block", value: "svg" }],
};
const binding: ObjectPattern = {
  type: "ObjectPattern",
  properties: [
    {
      type: "Property",
      kind: "init",
      method: false,
      computed: false,
      shorthand: false,
      key: icon,
      value: {
        type: "AssignmentPattern",
        left: icon,
        right: { type: "Literal", value: null },
      },
    },
    { type: "RestElement", argument: icon },
  ],
};
const tree: Program = {
  type: "Program",
  sourceType: "module",
  body: [
    {
      type: "VariableDeclaration",
      kind: "const",
      declarations: [{ type: "VariableDeclarator", id: binding, init: icon }],
    },
  ],
};
const scope: AttachedScope = attachScopes(tree);
scope.addDeclaration(tree.body[0], false, false);
function names(node: Pattern): string[] {
  if (node.type === "Identifier") return [node.name];
  if (node.type === "ArrayPattern")
    return node.elements.flatMap((item) => (item ? names(item) : []));
  return extractAssignedNames(node);
}
const found: boolean = names(binding).every((name) => scope.contains(name));
const plugin: BaseNode = { type: "PluginNode", loc: null };
attachScopes(plugin, "custom");
// @ts-expect-error A node needs its discriminator.
extractAssignedNames({ name: "no tag" });
// @ts-expect-error Only strings name identifiers.
const invalid: Identifier = { type: "Identifier", name: 1 };
// @ts-expect-error A range needs both offsets.
const half: BaseNode = { type: "Expression", range: [0] };
const empty: BaseNode = {
  type: "Node",
  // @ts-expect-error A location needs both coordinates.
  loc: { start: { line: 1, column: 2 } },
};
// @ts-expect-error A literal cannot bind a name.
const literal: Pattern = { type: "Literal", value: 1 };
// @ts-expect-error A comment is not a number.
const comment: BaseNode = { type: "Node", leadingComments: [3] };
