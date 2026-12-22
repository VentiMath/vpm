"use strict";
function format(template, ...args) {
  if (!args.length) return String(template);
  let index = 0;
  const text = String(template).replace(/%[%sdijo]/g, (token) => {
    if (token === "%%") return "%";
    const value = args[index++];
    switch (token) {
      case "%d":
      case "%i":
        return String(Number(value));
      case "%s":
        return String(value);
      case "%o":
        if (
          value !== null &&
          typeof value === "object" &&
          !Object.keys(value).length
        )
          return String(value);
        if (typeof value === "string") return value;
    }
    return String(JSON.stringify(value));
  });
  return index < args.length ? [text, ...args.slice(index)].join(" ") : text;
}
class InvariantError extends Error {
  constructor(template, ...args) {
    super(format(template, ...args));
    this.name = "Invariant Violation";
  }
}
function invariant(condition, template, ...args) {
  if (!condition) throw new InvariantError(template, ...args);
}
invariant.as = function (Type, condition, template, ...args) {
  if (!condition) throw new Type(format(template, ...args));
};
module.exports = { invariant, format, InvariantError };
