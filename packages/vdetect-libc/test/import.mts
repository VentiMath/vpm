import { GLIBC, MUSL, family, isNonGlibcLinux, version } from "vdetect-libc";
const name: typeof GLIBC | typeof MUSL | null = await family();
const other: boolean = await isNonGlibcLinux();
const ver: string | null = await version();
