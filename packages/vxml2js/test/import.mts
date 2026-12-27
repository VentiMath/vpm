import xml, { parseStringPromise, type ParserOptions } from "vxml2js";
const opts: ParserOptions = { explicitChildren: true };
const result: Promise<unknown> = parseStringPromise(
  new xml.Builder().buildObject({ r: "x" }),
  opts,
);
void result;
