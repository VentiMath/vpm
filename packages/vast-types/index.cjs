"use strict";
const schema = require("./schema.cjs");
const { NodePath, Path } = require("./paths.cjs");

const aborted = Symbol("stop");
class PathVisitor {
  constructor() {
    this._changed = false;
  }
  static fromMethodsObject(methods) {
    return methods instanceof PathVisitor
      ? methods
      : Object.assign(new PathVisitor(), methods);
  }
  static visit(root, methods) {
    return PathVisitor.fromMethodsObject(methods).visit(root);
  }
  wasChangeReported() {
    return this._changed;
  }
  reportChanged() {
    this._changed = true;
  }
  visit(root) {
    const start =
      root instanceof NodePath ? root : new NodePath({ root }).get("root");
    const table = new Map(),
      visitor = this;
    visitor._changed = false;
    function methodFor(tag) {
      if (table.has(tag)) return table.get(tag);
      let handler = visitor["visit" + tag];
      if (!handler && Object.hasOwn(schema.namedTypes, tag)) {
        for (const parent of schema.getSupertypeNames(tag)) {
          if ((handler = visitor["visit" + parent])) break;
        }
      }
      table.set(tag, handler);
      return handler;
    }
    function children(path) {
      const value = path.value;
      if (Array.isArray(value)) {
        path.each(walk);
        return;
      }
      if (!value || typeof value !== "object") return;
      const names = schema.getFieldNames(value);
      if (
        value.comments &&
        (visitor.visitComment ||
          visitor.visitCommentBlock ||
          visitor.visitCommentLine ||
          visitor.visitLine ||
          visitor.visitBlock)
      )
        names.unshift("comments");
      for (const key of names) {
        const item = value[key];
        if (item && typeof item === "object") walk(path.get(key));
      }
    }
    function walk(path) {
      const value = path.value;
      if (!value || typeof value !== "object") return;
      const handler = value.type && methodFor(value.type);
      if (!handler) {
        children(path);
        return;
      }
      let done = false;
      const context = Object.create(visitor);
      context.currentPath = path;
      context.traverse = (p, methods) => {
        done = true;
        if (methods) {
          for (const key of schema.getFieldNames(p.value))
            if (typeof p.value[key] === "object" && p.value[key])
              PathVisitor.visit(p.get(key), methods);
        } else children(p);
      };
      context.visit = (p, methods) => {
        done = true;
        return methods ? PathVisitor.visit(p, methods) : walk(p);
      };
      context.reportChanged = () => visitor.reportChanged();
      context.abort = () => {
        throw aborted;
      };
      const result = handler.call(context, path);
      if (result === false) return;
      if (result !== undefined) {
        if (result !== path.value) {
          path.replace(result);
          visitor.reportChanged();
        }
        if (!done) children(path);
      } else if (!done)
        throw Error(
          "A visitor must traverse its path, return a replacement or return false",
        );
    }
    try {
      walk(start);
    } catch (error) {
      if (error !== aborted) throw error;
    }
    return start.value;
  }
}
module.exports = {
  ...schema,
  NodePath,
  Path,
  PathVisitor,
  visit: PathVisitor.visit,
};
