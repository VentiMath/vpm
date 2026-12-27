import layout = require("vcliui");
const ui: layout.Display = layout({ width: 80 });
const row: layout.Row = ui.div("Help", { text: "Usage", align: "right" });
void row;
// @ts-expect-error invalid alignment
ui.span({ text: "hello", align: "up" });
