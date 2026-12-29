"use strict";
const { declare } = require("vbabel-helper-plugin-utils");
const syntax = require("vbabel-plugin-syntax-flow").default;

const mode = Symbol("flow");
const skip = 0,
  check = 1,
  strip = 2;

function readDirectives(comments) {
  let found = false;
  for (const comment of comments) {
    const text = comment.value;
    if (!text.includes("@")) continue;
    const clean = text.replace(
      /(?<![\w@])@(?:no)?flow(?![\w-])(?:[ \t]+(?:strict-local|strict|weak)(?![\w-]))?/g,
      "",
    );
    if (clean === text) continue;
    found = true;
    comment.value = clean;
    if (!/[^*\s]/.test(clean)) comment.ignore = true;
  }
  return found;
}
function allowed(path, state) {
  if (state[mode] === check)
    throw path.buildCodeFrameError(
      "A @flow directive is required when using Flow annotations with the `requireDirective` option.",
    );
  return state[mode] === strip;
}
const onlyType = (value) => value === "type" || value === "typeof";
function drop(path, state) {
  if (allowed(path, state)) path.remove();
}

function transform(
  api,
  { allowDeclareFields = false, requireDirective = false },
) {
  api.assertVersion(7);
  return {
    name: "transform-flow-strip-types",
    inherits: syntax,
    visitor: {
      Program(_, state) {
        const file = state.file;
        if (
          file.opts.parserOpts.plugins.some(
            (flag) => (Array.isArray(flag) ? flag[0] : flag) === "typescript",
          )
        ) {
          state[mode] = skip;
          return;
        }
        const directed = readDirectives(file.ast.comments || []);
        state[mode] = requireDirective && !directed ? check : strip;
      },
      ImportDeclaration(path, state) {
        const { node } = path;
        if (onlyType(node.importKind)) return drop(path, state);
        const list = node.specifiers;
        if (
          !list.some((item) => onlyType(item.importKind)) ||
          !allowed(path, state)
        )
          return;
        const keep = list.filter((item) => !onlyType(item.importKind));
        if (keep.length) node.specifiers = keep;
        else path.remove();
      },
      "ExportNamedDeclaration|ExportAllDeclaration"(path, state) {
        if (onlyType(path.node.exportKind)) drop(path, state);
      },
      TypeCastExpression(path, state) {
        if (!allowed(path, state)) return;
        let value = path.node.expression;
        while (value.type === "TypeCastExpression") value = value.expression;
        path.replaceWith(value);
      },
      Function(path, state) {
        if (state[mode] === skip) return;
        const args = path.node.params;
        if (args[0]?.name === "this" && allowed(path, state)) args.shift();
        for (const arg of args)
          if (arg.optional && allowed(path, state)) arg.optional = false;
      },
      AssignmentPattern(path, state) {
        const target = path.node.left;
        if (target.optional && allowed(path, state)) target.optional = false;
      },
      Class(path, state) {
        if (state[mode] === skip) return;
        const cls = path.node;
        if (cls.implements?.length && allowed(path, state))
          cls.implements = null;
        // Fields must be settled before other class transforms run.
        for (const member of path.get("body.body")) {
          if (!member.isClassProperty()) continue;
          const field = member.node;
          if (field.declare) {
            if (!allowed(member, state)) continue;
            if (!allowDeclareFields)
              throw member.buildCodeFrameError(
                "The 'declare' modifier requires the 'allowDeclareFields' option.",
              );
            member.remove();
          } else if (state[mode] === strip) {
            if (
              !allowDeclareFields &&
              !field.value &&
              !field.decorators?.length
            )
              member.remove();
            else {
              field.variance = null;
              field.typeAnnotation = null;
            }
          }
        }
      },
      // Babel's Flow alias covers the remaining declarations, annotations,
      // predicates, variance and generic arguments, including optional calls.
      Flow: drop,
    },
  };
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare(transform);
