import postcss from "./index.cjs";
export default postcss;
export { postcss };
export const {
  parse,
  root,
  rule,
  atRule,
  decl,
  comment,
  stringify,
  Node,
  Root,
  Input,
  Container,
  Rule,
  AtRule,
  Declaration,
  Comment,
  CssSyntaxError,
  Processor,
  Result,
  LazyResult,
} = postcss;
