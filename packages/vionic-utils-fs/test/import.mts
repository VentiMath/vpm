import api, { readdirp, type WalkerItem } from "vionic-utils-fs";
const filter = (item: WalkerItem) => item.stats.isFile();
const files: Promise<string[]> = readdirp("sdk", { filter });
api.readdirSafe("dir").then((items) => items.map((s) => s.toUpperCase()));
