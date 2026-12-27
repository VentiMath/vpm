import colors = require("vyoctocolors-cjs");
const message: string = colors.bold(colors.cyan("Yes"));
const answer: string = colors.dim(colors.yellowBright("No"));
void [message, answer];
// @ts-expect-error formatters take text
colors.red(1);
