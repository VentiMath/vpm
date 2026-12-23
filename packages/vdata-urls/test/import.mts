import parse, { fromURLRecord } from "vdata-urls";
import { parseURL } from "vwhatwg-url";
const item = parse("data:,abc");
const record = parseURL("data:,abc");
if (record) {
  const body: Uint8Array | undefined = fromURLRecord(record)?.body;
}
const params: string | undefined = item?.mimeType.parameters.get("charset");
