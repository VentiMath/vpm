import get, { type Helper, minVersion } from "vbabel-helpers";
const helper: Helper = get("defineProperty", (name) => ({
  type: "Identifier",
  name,
}));
const version: string = minVersion("get");
