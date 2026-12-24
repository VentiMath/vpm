import api, {
  CachedInputFileSystem,
  ResolverFactory,
  type FileSystem,
} from "venhanced-resolve";
declare const fs: FileSystem;
const fileSystem = new CachedInputFileSystem(fs, 4000);
const r = ResolverFactory.createResolver({
  fileSystem,
  conditionNames: ["node", "import"],
});
const p: string = r.resolveSync({}, "/", "style");
api.ResolverFactory.createResolver().resolve(
  {},
  "/",
  "file",
  (err, file) => {},
);
