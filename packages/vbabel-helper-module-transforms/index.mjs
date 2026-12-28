import api from "./index.cjs";
export const {
  isModule,
  hasExports,
  isSideEffectImport,
  rewriteModuleStatementsAndPrepareHeader,
  buildNamespaceInitStatements,
  buildDynamicImport,
  ensureStatementsHoisted,
  getModuleName,
  getDynamicImportSource,
  wrapInterop,
  rewriteThis,
} = api;
