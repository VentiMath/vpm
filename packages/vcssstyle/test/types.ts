import styles = require("vcssstyle");
const el = new styles.CSSStyleDeclaration((text) => text.toLowerCase());
el.backgroundColor = "#fff";
el["grid-column"] = "2 / 3";
const name: string = el[0];
// @ts-expect-error length reflects the stored declarations
el.length = 0;
