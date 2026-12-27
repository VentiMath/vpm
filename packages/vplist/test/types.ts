import { build, parse, type PlistValueWithoutBigInt } from "vplist";
const wire: string = build(
  { k: ["value", true, 123n], bytes: new Uint8Array(3) },
  { pretty: false },
);
const parsed: PlistValueWithoutBigInt = parse(wire, { bigint: false });
void parsed;
// @ts-expect-error the default retains large exact integers
const narrow: PlistValueWithoutBigInt = parse(wire);
void narrow;
