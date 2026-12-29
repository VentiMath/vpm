import resolve = require("vbrowserslist");
const options: resolve.Options = { env: "production", mobileToDesktop: true };
const values: string[] = resolve(undefined, options);
const config: string | undefined = resolve.resolve(["chrome 100"]).configFile;
// @ts-expect-error Only strings describe target queries.
resolve([false]);
