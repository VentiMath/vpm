import { transformSync, type PluginFactory, parseAsync } from "vbabel-core";
const plugin: PluginFactory = (api) => ({
  visitor: {
    Identifier(p) {
      if (p.isIdentifier({ name: "old" }))
        p.replaceWith(api.types.identifier("next"));
    },
  },
});
const code: string | null | undefined = transformSync("fn(old)", {
  plugins: [plugin],
})?.code;
const result = await parseAsync("fn()");
