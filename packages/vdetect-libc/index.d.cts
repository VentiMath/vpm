export const GLIBC: "glibc";
export const MUSL: "musl";
type Family = typeof GLIBC | typeof MUSL | null;
export function familySync(): Family;
export function family(): Promise<Family>;
export function versionSync(): string | null;
export function version(): Promise<string | null>;
export function isNonGlibcLinuxSync(): boolean;
export function isNonGlibcLinux(): Promise<boolean>;
