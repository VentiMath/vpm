import json5, { parse, type Reviver } from "vjson5";
const clean: Reviver = (key, value) => (key === "skip" ? undefined : value);
const opts = json5.parse<{ plugins: string[] }>("{}", clean);
const flags = parse<boolean[]>("[true]");
