"use strict";
// Print structured Babel nodes directly. The application parser also
// preserves spelling for structural type bodies with no editable children.
const keywords = new Map(
  "Any Unknown Never Void Object Symbol String Number BigInt Boolean Null Undefined Intrinsic This"
    .split(" ")
    .map((s) => ["TS" + s + "Keyword", s.toLowerCase()]),
);
module.exports = function typeNode(w, n) {
  const keyword = keywords.get(n.type);
  if (keyword) return w.put(keyword);
  const emit = (node) => w.emit(node);
  const grouped = (node) => {
    const parens = [
      "TSUnionType",
      "TSIntersectionType",
      "TSFunctionType",
      "TSConditionalType",
    ].includes(node.type);
    if (parens) w.put("(");
    emit(node);
    if (parens) w.put(")");
  };
  switch (n.type) {
    case "TSTypeAnnotation":
      w.put(": ");
      return emit(n.typeAnnotation);
    case "TSTypeAliasDeclaration":
      w.put("type ");
      emit(n.id);
      emit(n.typeParameters);
      w.put(" = ");
      emit(n.typeAnnotation);
      return w.put(";");
    case "TSInterfaceDeclaration":
      w.put("interface ");
      emit(n.id);
      emit(n.typeParameters);
      if (n.extends?.length) {
        w.put(" extends ");
        w.list(n.extends);
      }
      w.put(" ");
      return emit(n.body);
    case "TSQualifiedName":
      emit(n.left);
      w.put(".");
      return emit(n.right);
    case "TSTypeReference":
      emit(n.typeName);
      return emit(n.typeArguments);
    case "TSInterfaceHeritage":
      emit(n.expression);
      return emit(n.typeArguments);
    case "TSTypeParameter":
      if (n.const) w.put("const ");
      if (typeof n.name === "string") w.put(n.name);
      else emit(n.name);
      if (n.constraint) {
        w.put(" extends ");
        emit(n.constraint);
      }
      if (n.default) {
        w.put(" = ");
        emit(n.default);
      }
      return;
    case "TSTypeParameterDeclaration":
    case "TSTypeParameterInstantiation":
      if (n.params) {
        w.put("<");
        w.list(n.params);
        if (n.extra?.trailingComma != null) w.put(",");
        return w.put(">");
      }
      break;
    case "TSInterfaceBody":
    case "TSTypeLiteral":
      if (n.body || n.members) {
        w.put("{ ");
        w.list(n.body || n.members, " ");
        return w.put(" }");
      }
      break;
    case "TSPropertySignature":
    case "TSMethodSignature":
      if (n.readonly) w.put("readonly ");
      w.key(n);
      if (n.optional) w.put("?");
      if (n.type === "TSMethodSignature") w.signature(n);
      else emit(n.typeAnnotation);
      return w.put(";");
    case "TSIndexSignature":
      if (n.readonly) w.put("readonly ");
      w.put("[");
      w.list(n.parameters);
      w.put("]");
      emit(n.typeAnnotation);
      return w.put(";");
    case "TSFunctionType":
      if (n.params) {
        emit(n.typeParameters);
        w.put("(");
        w.list(n.params);
        w.put(") => ");
        return emit(n.returnType.typeAnnotation);
      }
      break;
    case "TSParameterProperty":
      w.modifiers(n);
      return emit(n.parameter);
    case "TSUnionType":
    case "TSIntersectionType":
      for (const [i, part] of n.types.entries()) {
        if (i) w.put(n.type === "TSUnionType" ? " | " : " & ");
        if (
          n.type === "TSIntersectionType" ||
          part.type === "TSFunctionType" ||
          part.type === "TSConditionalType"
        )
          grouped(part);
        else emit(part);
      }
      return;
    case "TSTypePredicate":
      if (n.parameterName) {
        if (n.asserts) w.put("asserts ");
        emit(n.parameterName);
        if (n.typeAnnotation) {
          w.put(" is ");
          emit(n.typeAnnotation.typeAnnotation);
        }
        return;
      }
      break;
    case "TSTypeOperator":
      w.put(n.operator + " ");
      return grouped(n.typeAnnotation);
    case "TSTypeQuery":
      if (n.exprName) {
        w.put("typeof ");
        emit(n.exprName);
        return emit(n.typeArguments);
      }
      break;
    case "TSIndexedAccessType":
      if (n.objectType) {
        grouped(n.objectType);
        w.put("[");
        emit(n.indexType);
        return w.put("]");
      }
      break;
    case "TSArrayType":
      grouped(n.elementType);
      return w.put("[]");
    case "TSLiteralType":
      if (n.literal) return emit(n.literal);
      break;
    case "TSParenthesizedType":
      if (n.typeAnnotation) {
        w.put("(");
        emit(n.typeAnnotation);
        return w.put(")");
      }
      break;
    case "TSTupleType":
      if (n.elementTypes) {
        w.put("[");
        w.list(n.elementTypes);
        return w.put("]");
      }
      break;
    case "TSNamedTupleMember":
      emit(n.label);
      w.put(n.optional ? "?: " : ": ");
      return emit(n.elementType);
    case "TSConditionalType":
      if (n.checkType) {
        emit(n.checkType);
        w.put(" extends ");
        emit(n.extendsType);
        w.put(" ? ");
        emit(n.trueType);
        w.put(" : ");
        return emit(n.falseType);
      }
      break;
  }
  if (typeof n.extra?.raw === "string") return w.put(n.extra.raw);
  throw new TypeError("Unsupported TypeScript node " + n.type);
};
