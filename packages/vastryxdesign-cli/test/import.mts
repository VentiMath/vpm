import cli, { query, type Result } from "vastryxdesign-cli";
const name: string = cli.version;
const result: Result = query("component", ["Button"]);
// @ts-expect-error Only page and block recipes exist.
cli.query("template", [], { type: "feature" });
