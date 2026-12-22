import indentString = require("vindent-string");
declare namespace redent {
  type Options = indentString.Options;
}
declare function redent(
  text: string,
  count?: number,
  options?: redent.Options,
): string;
export = redent;
