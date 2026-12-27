import { Builder, Parser, parseString } from "vxml2js";
const parser = new Parser({
  explicitChildren: true,
  preserveChildrenOrder: true,
  trim: true,
});
parser.parseString("<r/>", (err, value) => {
  if (!err)
    new Builder({ headless: true, rootName: "feature" }).buildObject(value);
});
parseString(new Uint8Array(3), { explicitRoot: false }, (err) => void err);
// @ts-expect-error no loose mode
new Parser({ strict: false });
