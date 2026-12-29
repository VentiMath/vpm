import api, { List, OrderedMap } from "vimmutable";
const dims: List<string> = List(["cm", "in"]);
const table = OrderedMap([["size", dims] as const]);
const units: string[] = table
  .get("size", dims)
  .map((u) => u.toUpperCase())
  .toArray();
const h: number = api.hash(units);
