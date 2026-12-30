import app = require("vastryxdesign-cli");
const matched: app.Match[] = app.query("search", ["Button"], { limit: 2 }).data
  .results;
const declared: string | null = app.query("doctor").data.declared;
// @ts-expect-error The offline package never upgrades a project.
app.query("upgrade", ["--apply"]);
