import {
  type ImportPath,
  ImportInjector,
  addNamed,
  isModule,
} from "vbabel-helper-module-imports";
declare const path: ImportPath;
if (isModule(path)) new ImportInjector(path, "abc").addDefault();
addNamed(path, "a", "abc", { importedType: "es6" });
// @ts-expect-error unknown interop
addNamed(path, "a", "abc", { importedInterop: "auto" });
