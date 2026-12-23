import patches = require("vcsstools-css-syntax-patches-for-csstree");
const grammar: string = patches.next.types.color;
// @ts-expect-error syntax fragments are strings
patches.next.properties.width = 5;
