import {
  glob,
  globSync,
  convertPathToPattern,
  isDynamicPattern,
  escapePath,
  type GlobOptions,
} from "vtinyglobby";
const opt: GlobOptions = { onlyFiles: false, deep: 2, ignore: "**/*.test.*" };
const r: string[] = await glob(["**/*.tsx"] as const, opt);
const literal = escapePath("src/(private)");
const dynamic: boolean = isDynamicPattern(literal);
globSync(convertPathToPattern(literal));
// @ts-expect-error no regular expressions
glob(/.*/);
