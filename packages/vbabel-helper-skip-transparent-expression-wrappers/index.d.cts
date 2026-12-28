export interface ExpressionNode {
  readonly type: string;
}
export interface TransparentExpression extends ExpressionNode {
  readonly type:
    | "ParenthesizedExpression"
    | "TypeCastExpression"
    | "TSAsExpression"
    | "TSSatisfiesExpression"
    | "TSNonNullExpression"
    | "TSTypeAssertion";
  readonly expression: ExpressionNode;
}
export interface ExpressionPath {
  readonly node: ExpressionNode | null;
  get(key: "expression"): ExpressionPath;
}
export declare function isTransparentExprWrapper(
  node: ExpressionNode | null | undefined,
): node is TransparentExpression;
type Inner<T, Depth extends unknown[] = []> = Depth["length"] extends 12
  ? ExpressionNode
  : T extends TransparentExpression
    ? Inner<T["expression"], [...Depth, 0]>
    : T;
export declare function skipTransparentExprWrapperNodes<
  T extends ExpressionNode | null | undefined,
>(node: T): Inner<T>;
export declare function skipTransparentExprWrappers<P extends ExpressionPath>(
  path: P,
): P | ReturnType<P["get"]>;
