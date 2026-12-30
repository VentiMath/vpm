import app = require("vastryxdesign-cli");
const matched: app.Match[] = app.query("search", ["Button"], { limit: 2 }).data
  .results;
const declared: string | null = app.query("doctor").data.declared;
// @ts-expect-error Only execute accepts upgrade.
app.query("upgrade", ["--apply"]);
const template: app.Result = app.execute("template", ["table", "src/Page.tsx"]);
