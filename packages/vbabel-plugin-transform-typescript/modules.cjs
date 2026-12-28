"use strict";

// This pass runs while the references in the type tree still exist. A value
// under an assertion ("value as Type") survives even though the type goes.
function readsValue(ref) {
  const parent = ref.parent;
  switch (parent.type) {
    case "TSTypeReference":
    case "TSTypeQuery":
    case "TSQualifiedName":
    case "TSExpressionWithTypeArguments":
    case "TSImportType":
      return false;
    case "ExportSpecifier":
      return (
        parent.exportKind !== "type" &&
        ref.parentPath.parent.exportKind !== "type"
      );
    default:
      return true;
  }
}
function erased(node) {
  return (
    !!node &&
    (node.declare ||
      node.type === "TSInterfaceDeclaration" ||
      node.type === "TSTypeAliasDeclaration" ||
      node.type === "TSDeclareFunction")
  );
}

function jsxBindings(path, options) {
  const names = {
    jsx: options.jsxPragma ?? "React",
    jsxFrag: options.jsxPragmaFrag ?? "React.Fragment",
  };
  for (const comment of path.hub.file.ast.comments ?? []) {
    for (const match of comment.value.matchAll(
      /(?:^|\s)@(jsxFrag|jsx)\s+([^\s*]+)/g,
    ))
      names[match[1]] = match[2];
  }
  const reserved = new Set([
    names.jsx.split(".")[0],
    names.jsxFrag.split(".")[0],
  ]);
  let jsx;
  return (name) => {
    if (!reserved.has(name)) return false;
    if (jsx === undefined) {
      jsx = false;
      path.traverse({
        "JSXElement|JSXFragment"(p) {
          jsx = true;
          p.stop();
        },
      });
    }
    return jsx;
  };
}

function imports(path, t, options) {
  const body = path.get("body");
  const aliases = new Set();
  let keepJSX;
  let moduleSyntax = false;
  for (const statement of body) {
    const node = statement.node;
    if (statement.isExportDeclaration()) moduleSyntax = true;
    const declaration = statement.isExportDeclaration()
      ? node.declaration
      : node;
    if (erased(declaration)) {
      for (const name of Object.keys(t.getBindingIdentifiers(declaration)))
        aliases.add(name);
      if (declaration.id?.name) aliases.add(declaration.id.name);
    }
    if (!statement.isImportDeclaration()) continue;
    moduleSyntax = true;
    if (node.importKind === "type") {
      for (const spec of node.specifiers) aliases.add(spec.local.name);
      statement.remove();
      continue;
    }
    const specifiers = statement.get("specifiers");
    if (!specifiers.length) continue;
    for (const spec of specifiers) {
      const name = spec.node.local.name;
      if (spec.node.importKind !== "type") {
        if (options.onlyRemoveTypeImports) continue;
        const binding = path.scope.getBinding(name);
        if (!binding || binding.referencePaths.some(readsValue)) continue;
        keepJSX ??= jsxBindings(path, options);
        if (keepJSX(name)) continue;
      }
      aliases.add(name);
      spec.remove();
    }
    if (!options.onlyRemoveTypeImports && !node.specifiers.length)
      statement.remove();
  }
  if (!moduleSyntax) return;
  // A type and a value may legally share a name. A surviving local binding
  // takes precedence over a removed declaration in a local export list.
  const onlyType = (name) => {
    if (!aliases.has(name)) return false;
    const binding = path.scope.getOwnBinding(name);
    return (
      !binding || !!binding.path.node.declare || !!binding.path.parent.declare
    );
  };
  for (const statement of body) {
    if (statement.removed) continue;
    if (erased(statement.node)) {
      statement.remove();
      continue;
    }
    if (!statement.isExportDeclaration()) continue;
    const node = statement.node;
    if (node.exportKind === "type" || erased(node.declaration)) {
      statement.remove();
    } else if (statement.isExportDefaultDeclaration()) {
      if (
        node.declaration.type === "Identifier" &&
        onlyType(node.declaration.name)
      )
        statement.remove();
    } else if (statement.isExportNamedDeclaration() && node.specifiers.length) {
      for (const spec of statement.get("specifiers")) {
        if (
          spec.node.exportKind === "type" ||
          (!node.source && onlyType(spec.node.local?.name))
        )
          spec.remove();
      }
      if (!node.specifiers.length) statement.remove();
    }
  }
  // A module with no value imports or exports must still have module scope.
  if (
    path.node.sourceType === "module" &&
    !path.node.body.some(
      (n) => t.isImportDeclaration(n) || t.isExportDeclaration(n),
    )
  )
    path.pushContainer("body", t.exportNamedDeclaration(null, []));
}
module.exports = { imports };
