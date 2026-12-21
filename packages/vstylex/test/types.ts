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
