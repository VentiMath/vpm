import {
  attrs,
  props,
  type StyleXStyles,
  type StyleXClassNameFor,
  type StyleXVar,
  type VarGroup,
} from "vstylex";
declare const primary: StyleXClassNameFor<"color", "blue">;
declare const theme: VarGroup<{ text: "blue" }>;
const text: StyleXVar<"blue"> = theme.text;
const input: StyleXStyles = [
  { color: primary },
  false,
  [{ $$css: "button", padding: "pad" }, { "--text": text }],
];
const css: string | undefined = attrs(input).style;
const color: string | number | undefined = props(input).style?.["--text"];
void css;
void color;
// @ts-expect-error HTML style attributes are strings
const bad: object = attrs(input).style;
// @ts-expect-error precompiled styles cannot be a function
props(() => input);

declare const scope: unique symbol;
type Press = import("vstylex").Types.Num<0>;
declare const vars: VarGroup<
  { press: Press; nested: { space: 2 } },
  typeof scope
>;
const alpha: StyleXVar<Press> = vars.press;
const spacing: StyleXVar<2> = vars.nested.space;
props({ "--press": alpha, "--space": spacing });
// @ts-expect-error Typed numbers are not interchangeable with spacing tokens.
const wrong: StyleXVar<2> = vars.press;
