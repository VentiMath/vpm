import tools = require("vrolldown-pluginutils");
import {
  include,
  exclude,
  code,
  id,
  moduleType,
  or,
  and,
} from "vrolldown-pluginutils/filter";
const rules: tools.TopLevelFilterExpression[] = [
  exclude(id(/node_modules/)),
  include(and(code("class"), or(moduleType("ts"), moduleType("js")))),
];
const yes: boolean = tools.interpreter(
  rules,
  "class Score {}",
  "file.js",
  "js",
);
const patterns: RegExp[] = tools.makeIdFiltersToMatchWithQuery([
  /\.ts$/,
] as const);
const paths: string = tools.makeIdFiltersToMatchWithQuery("*.tsx");
// @ts-expect-error Top-level include/exclude is required.
tools.interpreter(id("thing"));
