import {
  skipTransparentExprWrappers,
  type ExpressionPath,
  isTransparentExprWrapper,
} from "vbabel-helper-skip-transparent-expression-wrappers";
interface Path extends ExpressionPath {
  readonly id: number;
  get(key: "expression"): Path;
}
declare const path: Path;
const id: number = skipTransparentExprWrappers(path).id;
if (isTransparentExprWrapper(path.node)) path.node.expression.type;
// @ts-expect-error nodes need a type
isTransparentExprWrapper({ name: "test" });
