import runner = require("vnative-run");
const result: Promise<string> = runner.run(["android", "--list", "--json"]);
// @ts-expect-error separate arguments only
runner.run("ios --list --json");
// @ts-expect-error a custom host must supply every boundary
runner.run(["ios", "--list", "--json"], { exec: async () => "[]" });
