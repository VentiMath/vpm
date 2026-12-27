import { decode, encode, type Settings } from "vini";
const data: Settings = decode(
  encode({ name: "Device", hardware: { density: 420 }, tag: ["one", "two"] }),
);
if (typeof data.target === "string") data.target.toUpperCase();
// @ts-expect-error decoding accepts text
decode(12);
