import api = require("venhanced-resolve");
declare const fs: api.FileSystem;
const cache = new api.CachedInputFileSystem(fs, 4000);
const resolver = api.ResolverFactory.createResolver({
  fileSystem: cache,
  useSyncFileSystemCalls: true,
  extensions: [".css"],
  mainFields: ["style"],
});
resolver.resolve(
  {},
  "/styles",
  "theme",
  { fileDependencies: new Set<string>() },
  (err, file, info) => {
    if (err) throw err;
    file?.toUpperCase();
    info?.path.toUpperCase();
  },
);
resolver.hooks.result.tap("track", (hit) => hit.path);
const name: string = resolver.resolveSync({}, "/styles", "theme");
cache.purge([name]);
// @ts-expect-error request is a string
resolver.resolveSync({}, "/styles", 1);
