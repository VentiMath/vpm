import potential from "vis-potential-custom-element-name";
const found: boolean = potential("math-preview");
// @ts-expect-error typed callers pass a string
potential(4);
