import postcss from "./index.cjs";
export default postcss;
export { postcss };
export {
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
} from "./index.cjs";
export type {
  Plugin,
  Options,
  Source,
  Position,
  Message,
  Child,
  Helpers,
  RuleProps,
  AtProps,
  DeclProps,
  CommentProps,
} from "./index.cjs";
