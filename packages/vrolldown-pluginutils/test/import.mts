import {
  filterVitePlugins,
  makeIdFiltersToMatchWithQuery,
} from "vrolldown-pluginutils";
import { exprInterpreter, queries } from "vrolldown-pluginutils/filter";
const result: boolean = exprInterpreter(
  queries({ lang: "en", raw: false }),
  "",
  "file?lang=en",
);
const plugins: { name: string }[] = filterVitePlugins([
  { name: "foo" },
  false,
  [{ name: "bar" }],
]);
const items: (string | RegExp)[] = makeIdFiltersToMatchWithQuery(["a", /b/]);
