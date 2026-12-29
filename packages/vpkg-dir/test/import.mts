import directory, { sync } from "vpkg-dir";
const path: string | null = await directory("src");
const root: typeof sync = directory.sync;
// @ts-expect-error A sync result is nullable.
sync().toLowerCase();
