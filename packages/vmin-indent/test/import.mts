import minIndent from "vmin-indent";
const count: number = minIndent(" name");
// @ts-expect-error no options parameter
minIndent("", {});
