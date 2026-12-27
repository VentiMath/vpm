import create, { type Column } from "vcliui";
const c: Column = { text: "--save", padding: [0, 2, 0, 2], width: 13 };
const view = create();
view.span(c, "Save the path");
view.div();
const help: string = view.toString();
void help;
// @ts-expect-error width should be numeric
create({ width: "80" });
