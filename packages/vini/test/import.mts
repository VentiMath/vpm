import ini, { parse, stringify } from "vini";
const cfg = parse("target=android-35");
const next: string = stringify(cfg, { platform: "win32" });
ini.decode(next);
