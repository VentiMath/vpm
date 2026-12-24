import ansi = require("vfast-wrap-ansi");
const options: ansi.Options = { wordWrap: false };
const row: string = ansi.wrapAnsi("Choose a theme", 10, options);
// @ts-expect-error columns are numeric
ansi.wrapAnsi("choose", "wide");
