import cli, { query, type Result } from "vastryxdesign-cli";
const name: string = cli.version;
const result: Result = query("component", ["Button"]);
// @ts-expect-error Only page and block recipes exist.
cli.query("template", [], { type: "feature" });
const preview: Result = cli.execute("upgrade", [], {
  from: "0.1.2",
  path: "src",
});
