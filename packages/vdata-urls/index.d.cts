import MIMEType = require("vwhatwg-mimetype");
import type { URLRecord } from "vwhatwg-url";
declare function parse(input: string): parse.Result | null;
declare namespace parse {
  interface Result {
    mimeType: MIMEType;
    body: Uint8Array;
  }
  function fromURLRecord(record: URLRecord): Result | null;
}
export = parse;
