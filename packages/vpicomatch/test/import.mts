import pm, { scan, isMatch, matchBase, type Options } from "vpicomatch";
const opts: Options = { dot: true };
const enabled: boolean = pm("**/*.tsx", opts)("view.tsx");
const directories: string[] | undefined = scan("src/**/*", {
  parts: true,
}).parts;
isMatch("a.ts", "*.ts");
matchBase("lib/a.ts", "*.ts");
// @ts-expect-error no regular expressions
pm(/abc/);
