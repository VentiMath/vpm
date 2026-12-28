"use strict";
const { isModule } = require("vbabel-helper-module-imports");
const { isIdentifierName } = require("vbabel-helper-validator-identifier");
const {
  id,
  str,
  number,
  call,
  expr,
  block,
  fn,
  returned,
  binary,
  member,
  expose,
  marker,
} = require("./ast.cjs");
const runtime = require("./runtime.cjs");
const text = (node) => node.name ?? node.value;
const hasExports = (meta) => meta.hasExports;
function isSideEffectImport(info) {
  return (
    !info.imports.size &&
    !info.importsNamespace.size &&
    !info.reexports.size &&
    !info.reexportNamespace.size &&
    !info.reexportAll
  );
}

function loadMode(info, style, esOnly) {
  if (style === "none") return "none";
  const names = new Set([...info.imports.values(), ...info.reexports.values()]);
  const namespace = info.importsNamespace.size || info.reexportNamespace.size;
  if (!namespace && !names.has("default")) return "none";
  if (namespace || names.size > 1) {
    if (style === "node") return "node-namespace";
    return esOnly ? "default" : "namespace";
  }
  return style === "node" ? "node-default" : "default";
}

function read(info, imported, wrap) {
  info.referenced = true;
  const ref = id(info.name);
  const base = info.wrap && wrap ? wrap(ref, info.wrap) || ref : ref;
  if (
    imported === null ||
    (imported === "default" && info.interop === "node-default")
  )
    return base;
  return member(base, imported);
}

function replaceUses(binding, source, key, wrap) {
  if (!binding) return;
  if (binding.constantViolations.length)
    throw binding.constantViolations[0].buildCodeFrameError(
      "Cannot assign to imported binding " + binding.identifier.name,
    );
  for (const path of binding.referencePaths) {
    if (path.parentPath.isExportSpecifier() || path.removed) continue;
    let value = read(source, key, wrap);
    const parent = path.parent;
    if (path.isJSXIdentifier()) {
      const tag = (name) => ({ type: "JSXIdentifier", name });
      if (value.type === "Identifier") value = tag(value.name);
      else if (
        value.type === "MemberExpression" &&
        !value.computed &&
        value.object.type === "Identifier"
      ) {
        value = {
          type: "JSXMemberExpression",
          object: tag(value.object.name),
          property: tag(value.property.name),
        };
      } else
        throw path.buildCodeFrameError(
          "Lower JSX before lazy or quoted JSX imports",
        );
    } else if (
      value.type === "MemberExpression" &&
      ((path.key === "callee" &&
        (parent.type === "CallExpression" ||
          parent.type === "OptionalCallExpression")) ||
        (path.key === "tag" && parent.type === "TaggedTemplateExpression"))
    ) {
      // A bare imported function has no namespace object as its receiver.
      value = { type: "SequenceExpression", expressions: [number(0), value] };
    }
    if (parent.type === "ObjectProperty" && path.key === "value")
      parent.shorthand = false;
    path.replaceWith(value);
  }
}

function rewriteModuleStatementsAndPrepareHeader(program, options = {}) {
  if (!isModule(program)) throw new TypeError("Expected an ES module program");
  const { scope, node } = program;
  const { exportName = "exports", wrapReference } = options;
  if (!options.allowTopLevelThis) runtime.rewriteThis(program);
  // Earlier visitors can erase TypeScript types or replace JSX nodes.
  // Rebuild the binding table so only references still in this tree are changed.
  scope.crawl();
  if (scope.hasOwnBinding("Object")) scope.rename("Object");
  const meta = {
    exportName,
    exportNameListName: null,
    hasExports: false,
    local: new Map(),
    source: new Map(),
    stringSpecifiers: new Set(),
  };
  const declarations = new Map(),
    imports = new Map(),
    pending = [],
    removed = [];
  const uid = (hint) => scope.generateUidIdentifier(hint).name;
  function from(stmt) {
    const key = stmt.source.value;
    if (!meta.source.has(key)) {
      meta.source.set(key, {
        name: uid(key.split("/").pop() || "source"),
        interop: "none",
        loc: stmt.loc,
        imports: new Map(),
        importsNamespace: new Set(),
        reexports: new Map(),
        reexportNamespace: new Set(),
        reexportAll: null,
        lazy: false,
        referenced: false,
      });
      declarations.set(key, []);
    }
    declarations.get(key).push(stmt);
    return meta.source.get(key);
  }
  function exposeName(output) {
    if (output === "__esModule")
      throw program.buildCodeFrameError("Reserved export name __esModule");
    if (!isIdentifierName(output)) meta.stringSpecifiers.add(output);
  }
  function forward(info, name, key) {
    exposeName(name);
    if (key === null) info.reexportNamespace.add(name);
    else info.reexports.set(name, key);
    info.referenced = true;
  }
  // Collect dependencies in source order. Local export lists can refer to
  // imports declared later, so resolve those after the entire scan.
  for (const entry of program.get("body")) {
    const s = entry.node;
    if (s.type === "ImportDeclaration") {
      const info = from(s);
      for (const spec of s.specifiers) {
        const local = spec.local.name;
        const key =
          spec.type === "ImportNamespaceSpecifier"
            ? null
            : spec.type === "ImportDefaultSpecifier"
              ? "default"
              : text(spec.imported);
        if (key === null) info.importsNamespace.add(local);
        else info.imports.set(local, key);
        imports.set(local, { info, key, binding: scope.getBinding(local) });
      }
      removed.push(entry);
      continue;
    }
    if (s.type === "ExportAllDeclaration") {
      meta.hasExports = true;
      const info = from(s);
      info.reexportAll = { loc: s.loc };
      info.referenced = true;
      removed.push(entry);
      continue;
    }
    if (
      s.type !== "ExportDefaultDeclaration" &&
      s.type !== "ExportNamedDeclaration"
    )
      continue;
    meta.hasExports = true;
    let d = s.declaration;
    if (!d) {
      const info = s.source ? from(s) : null;
      for (const spec of s.specifiers) {
        const key =
          spec.type === "ExportNamespaceSpecifier" ? null : text(spec.local);
        const output = text(spec.exported);
        if (info) forward(info, output, key);
        else pending.push([output, key]);
      }
      removed.push(entry);
    } else if (s.type === "ExportNamedDeclaration") {
      for (const name of Object.keys(
        entry.get("declaration").getOuterBindingIdentifiers(),
      ))
        pending.push([name, name]);
      removed.push([entry, d]);
    } else {
      // A default expression captures a value once. An exported identifier
      // in a specifier list, on the other hand, is a live binding.
      if (d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") {
        d.id ??= id(uid("default"));
        pending.push(["default", d.id.name]);
        removed.push([entry, d]);
      } else {
        const temp = uid("default");
        pending.push(["default", temp]);
        removed.push([entry, null, temp]);
      }
    }
  }
  for (const [output, local] of pending) {
    const imported = imports.get(local);
    if (imported) {
      forward(imported.info, output, imported.key);
      continue;
    }
    exposeName(output);
    if (!meta.local.has(local)) {
      const kind = scope.getBinding(local)?.kind;
      meta.local.set(local, {
        names: [],
        kind: kind === "hoisted" || kind === "var" ? kind : "block",
      });
    }
    meta.local.get(local).names.push(output);
  }
  for (const [key, info] of meta.source) {
    const interop =
      options.importInterop ?? (options.noInterop ? "none" : "babel");
    const style =
      typeof interop === "function" ? interop(key, options.filename) : interop;
    if (!["none", "babel", "node"].includes(style))
      throw new TypeError("Unsupported import interop: " + style);
    info.interop = loadMode(info, style, options.esNamespaceOnly);
    info.wrap =
      options.getWrapperPayload?.(key, info, declarations.get(key)) ?? null;
  }
  for (const { binding, info, key } of imports.values())
    replaceUses(binding, info, key, wrapReference);
  for (const item of removed) {
    if (Array.isArray(item)) {
      const [entry, decl, local] = item;
      entry.replaceWith(
        decl ?? {
          type: "VariableDeclaration",
          kind: "const",
          declarations: [
            {
              type: "VariableDeclarator",
              id: id(local),
              init: entry.node.declaration,
            },
          ],
        },
      );
    } else item.remove();
  }
  node.sourceType = "script";
  if (
    options.strictMode !== false &&
    !node.directives.some((d) => d.value.value === "use strict")
  )
    node.directives.unshift({
      type: "Directive",
      value: { type: "DirectiveLiteral", value: "use strict" },
    });
  const headers = [];
  if (meta.hasExports && !options.strict)
    headers.push(
      marker(exportName, options.enumerableModuleMeta ?? options.loose),
    );
  for (const [local, record] of meta.local)
    for (const name of record.names)
      headers.push(expose(exportName, str(name), id(local)));
  if (!(options.constantReexports ?? options.loose))
    for (const info of meta.source.values()) {
      for (const [name, key] of info.reexports)
        headers.push(
          expose(exportName, str(name), read(info, key, wrapReference)),
        );
      for (const name of info.reexportNamespace)
        headers.push(
          expose(exportName, str(name), read(info, null, wrapReference)),
        );
    }
  return { meta, headers };
}

function buildNamespaceInitStatements(
  meta,
  info,
  constantReexports,
  wrapReference,
) {
  const statements = [];
  // Constant re-exports are read only after the caller emits require().
  if (constantReexports) {
    for (const [name, key] of info.reexports)
      statements.push(
        expose(
          meta.exportName,
          str(name),
          read(info, key, wrapReference),
          true,
        ),
      );
    for (const name of info.reexportNamespace)
      statements.push(
        expose(
          meta.exportName,
          str(name),
          read(info, null, wrapReference),
          true,
        ),
      );
  }
  if (!info.reexportAll) return statements;
  const key = () => id("key"),
    value = () => read(info, null, wrapReference);
  const skip = binary(
    "||",
    binary(
      "||",
      binary("===", key(), str("default")),
      binary("===", key(), str("__esModule")),
    ),
    call(
      member(member(member("Object", "prototype"), "hasOwnProperty"), "call"),
      id(meta.exportName),
      key(),
    ),
  );
  const body = block(
    {
      type: "IfStatement",
      test: skip,
      consequent: returned(null),
      alternate: null,
    },
    expose(meta.exportName, key(), member(value(), key()), constantReexports),
  );
  const keys = call(member("Object", "keys"), value());
  statements.push(expr(call(member(keys, "forEach"), fn([key()], body))));
  return statements;
}
module.exports = {
  isModule,
  hasExports,
  isSideEffectImport,
  rewriteModuleStatementsAndPrepareHeader,
  buildNamespaceInitStatements,
  ...runtime,
};
