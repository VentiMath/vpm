import loader, { createJiti, type JitiOptions } from "vjiti";
const opts: JitiOptions = { fsCache: false, moduleCache: false };
const plugin = await createJiti("file:///project/tool.mjs", opts).import(
  "./plugin.js",
);
const url: string = loader("/cli.js").esmResolve("./config.ts");
