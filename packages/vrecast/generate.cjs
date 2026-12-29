"use strict";
function quoted(value, quote, jsx) {
  const q =
    quote === "single" ||
    (quote === "auto" && value.includes('"') && !value.includes("'"))
      ? "'"
      : '"';
  if (jsx)
    return (
      q +
      value
        .replaceAll("&", "&amp;")
        .replaceAll(q, q === "'" ? "&apos;" : "&quot;")
        .replaceAll("<", "&lt;") +
      q
    );
  let body = JSON.stringify(value).slice(1, -1);
  if (q === "'") body = body.replaceAll('\\"', '"').replaceAll("'", "\\'");
  return q + body + q;
}
function generate(n, print, opts, parent, key) {
  const one = (item, slot) => print(item, n, slot);
  const field = (k) => one(n[k], k);
  const join = (k, sep = ", ") =>
    n[k].map((item) => (item ? one(item, k) : "")).join(sep);
  function body() {
    switch (n.type) {
      case "File":
        return field("program");
      case "Program":
        return [...(n.directives || []), ...n.body]
          .map((v) => one(v, "body"))
          .join("\n");
      case "Identifier":
      case "JSXIdentifier":
        return n.name;
      case "Literal":
      case "StringLiteral":
      case "BooleanLiteral":
      case "NumericLiteral":
      case "NullLiteral":
        if (n.type === "NullLiteral") return "null";
        if (typeof n.value === "string")
          return quoted(
            n.value,
            opts.quote,
            parent?.type === "JSXAttribute" && key === "value",
          );
        return String(n.value);
      case "JSXText":
      case "TemplateElement":
        return n.type === "JSXText" ? n.value : n.value.raw;
      case "JSXAttribute":
        return field("name") + (n.value ? "=" + field("value") : "");
      case "JSXSpreadAttribute":
        return "{..." + field("argument") + "}";
      case "JSXExpressionContainer":
        return "{" + field("expression") + "}";
      case "JSXEmptyExpression":
        return "";
      case "JSXOpeningFragment":
        return "<>";
      case "JSXClosingFragment":
        return "</>";
      case "JSXElement":
        return (
          field("openingElement") +
          (n.openingElement.selfClosing
            ? ""
            : join("children", "") + field("closingElement"))
        );
      case "JSXFragment":
        return "<>" + join("children", "") + "</>";
      case "JSXOpeningElement":
        return (
          "<" +
          field("name") +
          (n.typeParameters ? field("typeParameters") : "") +
          (n.attributes.length ? " " + join("attributes", " ") : "") +
          (n.selfClosing ? " />" : ">")
        );
      case "JSXClosingElement":
        return "</" + field("name") + ">";
      case "JSXMemberExpression":
        return field("object") + "." + field("property");
      case "ConditionalExpression":
        return (
          field("test") +
          " ? " +
          field("consequent") +
          " : " +
          field("alternate")
        );
      case "BinaryExpression":
      case "LogicalExpression":
      case "AssignmentExpression": {
        const left = n.left;
        const needs = [
          "BinaryExpression",
          "LogicalExpression",
          "AssignmentExpression",
          "ConditionalExpression",
          "SequenceExpression",
          "ArrowFunctionExpression",
        ].includes(left.type);
        return (
          (needs ? "(" + field("left") + ")" : field("left")) +
          " " +
          n.operator +
          " " +
          field("right")
        );
      }
      case "ObjectExpression":
      case "ObjectPattern":
        return n.properties.length ? "{ " + join("properties") + " }" : "{}";
      case "ObjectProperty":
      case "Property": {
        const head = n.computed ? "[" + field("key") + "]" : field("key");
        return n.shorthand && n.key.name === n.value.name
          ? head
          : head + ": " + field("value");
      }
      case "ArrayExpression":
        return "[" + join("elements") + "]";
      case "SpreadElement":
        return "..." + field("argument");
      case "CallExpression":
        return field("callee") + "(" + join("arguments") + ")";
      case "MemberExpression":
        return (
          field("object") +
          (n.computed ? "[" + field("property") + "]" : "." + field("property"))
        );
      case "ExpressionStatement":
        return field("expression") + ";";
      case "VariableDeclarator":
        return field("id") + (n.init ? " = " + field("init") : "");
      case "VariableDeclaration":
        return n.kind + " " + join("declarations") + ";";
      case "ImportDeclaration": {
        const named = [],
          other = [];
        for (const spec of n.specifiers)
          (spec.type === "ImportSpecifier" ? named : other).push(
            one(spec, "specifiers"),
          );
        if (named.length) other.push("{ " + named.join(", ") + " }");
        return (
          "import " +
          (n.importKind && n.importKind !== "value" ? n.importKind + " " : "") +
          (other.length ? other.join(", ") + " from " : "") +
          field("source") +
          ";"
        );
      }
      case "ImportDefaultSpecifier":
        return field("local");
      case "ImportNamespaceSpecifier":
        return "* as " + field("local");
      case "ExportSpecifier":
        return (
          (n.exportKind === "type" ? "type " : "") +
          field("local") +
          (n.exported.name !== n.local.name ? " as " + field("exported") : "")
        );
      case "ImportSpecifier":
        return (
          (n.importKind && n.importKind !== "value" ? n.importKind + " " : "") +
          field("imported") +
          (n.local && n.local.name !== n.imported.name
            ? " as " + field("local")
            : "")
        );
      default:
        throw new TypeError("Cannot generate a new " + n.type + " node");
    }
  }
  let result = body();
  if (n.comments && n.type !== "File")
    for (const c of n.comments) {
      const block = c.type === "CommentBlock" || c.type === "Block";
      const value = block ? "/*" + c.value + "*/" : "//" + c.value + "\n";
      result = c.trailing ? result + " " + value : value + " " + result;
    }
  return result;
}
module.exports = { generate };
