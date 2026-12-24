import pm = require("vpicomatch");
const accept: pm.Matcher = pm(["*.ts", "src/**/*"], { ignore: "**/vendor/**" });
const result: boolean = accept("src/a.ts");
const base: string = pm.scan("src/*", { parts: true }).base;
// @ts-expect-error paths must be strings
accept(null);
