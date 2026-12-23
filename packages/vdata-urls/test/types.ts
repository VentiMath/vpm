import parse = require("vdata-urls");
import { parseURL } from "vwhatwg-url";
const item: parse.Result | null = parse("data:,test");
const bytes: Uint8Array | undefined = item?.body;
const source = parseURL("data:,ab");
if (source) {
  const kind: string | undefined =
    parse.fromURLRecord(source)?.mimeType.essence;
}
// @ts-expect-error the record overload requires an actual URL record
parse.fromURLRecord("data:,test");
