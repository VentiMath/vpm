import find, { type Callback } from "vescalade";
import sync, { type Callback as SyncCallback } from "vescalade/sync";
const cb: Callback = async (dir, names) =>
  names.includes("package.json") ? dir : false;
const s: SyncCallback = (dir, names) =>
  names.includes("package.json") ? "package.json" : "";
const path: Promise<string | undefined> = find(".", cb);
const root: string | undefined = sync(".", s);
void path;
void root;
// @ts-expect-error async callbacks do not belong on the sync entry
sync(".", cb);
