import j, { withParser, type Collection } from "vjscodeshift";
const ts = withParser("tsx");
const list: Collection = ts("const label = <Badge/>;");
list.find(j.Identifier, { name: "label" }).forEach((path) => {
  path.node.name = "title";
});
list.toSource({ quote: "single" });
// @ts-expect-error unsupported parser
withParser("groovy");
