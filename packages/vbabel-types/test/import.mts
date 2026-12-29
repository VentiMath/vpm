import types, {
  type JSXElement,
  jsxElement,
  jsxOpeningElement,
  jsxIdentifier,
  isJSXElement,
  isIdentifier,
  cloneNode,
} from "vbabel-types";
const button: JSXElement = jsxElement(
  jsxOpeningElement(jsxIdentifier("Button"), [], true),
  null,
  [],
);
const again: JSXElement = cloneNode(button);
if (isJSXElement(again)) types.react.buildChildren(again);
function name(n: unknown) {
  if (isIdentifier(n)) return n.name.toUpperCase();
}
// @ts-expect-error a JSX name is required
jsxOpeningElement("Button", [], true);
