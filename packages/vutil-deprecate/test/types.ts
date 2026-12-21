import deprecate = require("vutil-deprecate");
import browser = require("vutil-deprecate/browser");
import node = require("vutil-deprecate/node");
const old = deprecate((n: number) => String(n), "use String");
const text: string = old(5);
const method = browser(function (this: { x: number }, a: number) {
  return this.x + a;
}, "old add");
const sum: number = method.call({ x: 1 }, 2);
const Value = node(
  class {
    constructor(public name: string) {}
  },
  "old value",
);
const name: string = new Value("hello").name;
void [text, sum, name];
// @ts-expect-error receiver is required
method(1);
// @ts-expect-error parameter types are preserved
old("5");
// @ts-expect-error a warning needs a message
deprecate(Math.max);
