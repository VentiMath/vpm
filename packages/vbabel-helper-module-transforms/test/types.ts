import m = require("vbabel-helper-module-transforms");
declare const program: m.ProgramPath;
const { meta, headers } = m.rewriteModuleStatementsAndPrepareHeader(program, {
  importInterop: (s) => (s === "pkg" ? "node" : "babel"),
});
for (const info of meta.source.values()) {
  if (!m.isSideEffectImport(info))
    headers.push(...m.buildNamespaceInitStatements(meta, info));
}
m.ensureStatementsHoisted(headers);
// @ts-expect-error unsupported interop
m.rewriteModuleStatementsAndPrepareHeader(program, { importInterop: "amd" });
