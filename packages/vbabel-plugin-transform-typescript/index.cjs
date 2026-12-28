"use strict";
const { declare } = require("vbabel-helper-plugin-utils");
const syntax = require("vbabel-plugin-syntax-typescript").default;
const { imports } = require("./modules.cjs");
const { prepareClass } = require("./classes.cjs");

function transform(api, options) {
  api.assertVersion(7);
  const t = api.types;
  return {
    name: "transform-typescript",
    inherits: syntax,
    visitor: {
      Program(path) {
        imports(path, t, options);
      },
      Class(path) {
        prepareClass(path, t, options);
      },
      "TSInterfaceDeclaration|TSTypeAliasDeclaration|TSDeclareFunction|TSIndexSignature|TSDeclareMethod"(
        p,
      ) {
        p.remove();
      },
      "TSModuleDeclaration|TSEnumDeclaration|TSImportEqualsDeclaration|TSExportAssignment|TSNamespaceExportDeclaration"(
        p,
      ) {
        if (
          p.node.declare ||
          p.node.importKind === "type" ||
          p.isTSNamespaceExportDeclaration()
        )
          p.remove();
        else
          throw p.buildCodeFrameError(
            "Unsupported TypeScript runtime construct: " + p.node.type,
          );
      },
      "TSNonNullExpression|TSAsExpression|TSSatisfiesExpression|TSTypeAssertion|TSInstantiationExpression"(
        p,
      ) {
        p.replaceWith(p.node.expression);
      },
      VariableDeclaration(p) {
        if (p.node.declare) p.remove();
      },
      VariableDeclarator(p) {
        if (p.node.definite) p.node.definite = null;
      },
      Function(p) {
        const n = p.node;
        n.returnType = n.typeParameters = null;
        if (n.params[0]?.name === "this") p.get("params.0").remove();
      },
      "Identifier|RestElement|ObjectPattern|ArrayPattern"({ node }) {
        if (node.typeAnnotation) node.typeAnnotation = null;
        if (node.optional) node.optional = null;
      },
      "CallExpression|OptionalCallExpression|NewExpression|TaggedTemplateExpression|JSXOpeningElement"({
        node,
      }) {
        if (node.typeParameters) node.typeParameters = null;
        if (node.typeArguments) node.typeArguments = null;
      },
    },
  };
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare(transform);
