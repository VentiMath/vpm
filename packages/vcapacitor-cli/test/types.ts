import cli = require("vcapacitor-cli");
const result: Promise<cli.SyncResult> = cli.sync("ios", { cwd: "." });
// @ts-expect-error only native platforms
cli.sync("web");
// @ts-expect-error no live server
cli.sync("android", { liveReload: true });
