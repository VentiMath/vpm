import potential = require("vis-potential-custom-element-name");
const found: boolean = potential("paper-sheet");
// @ts-expect-error the name is required
potential();
