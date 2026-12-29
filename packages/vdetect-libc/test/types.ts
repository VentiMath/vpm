import libc = require("vdetect-libc");
const kind: "gnu" | "musl" = libc.familySync() === libc.MUSL ? "musl" : "gnu";
const version: string | null = libc.versionSync();
const check: boolean = libc.isNonGlibcLinuxSync();
// @ts-expect-error non-Linux callers can get null
const name: string = libc.familySync();
