import plist, { parse, type PlistValue } from "vplist";
const value: PlistValue = parse(
  plist.build({ stamp: new Date() }, { dateMilliseconds: true }),
);
void value;
