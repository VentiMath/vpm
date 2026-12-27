import parse, { type Result } from "vyargs-parser";
const result: Result = parse.detailed(["init", "--save"], {
  configuration: { "populate--": true },
});
const extra: string[] | undefined = result.argv["--"];
void extra;
// @ts-expect-error invalid argument vector
parse([false]);
