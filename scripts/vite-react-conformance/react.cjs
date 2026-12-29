"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { plugin, scene, config } = require("./scene.cjs");
const code =
  'import {useState} from "react";export function Score({label}: {label:string}){const [n,setN]=useState(1);return <button css={{color:"purple"}} onClick={()=>setN(n+1)}>{label} {n}</button>}';
async function run() {
  const vite = await import("vite");
  const make = async (replacement, opts, command, hmr) =>
    vite.resolveConfig(
      {
        configFile: false,
        logLevel: "silent",
        server: { hmr },
        plugins: [(await plugin(replacement))(opts)],
      },
      command,
    );
  let configurations = 0;
  for (const options of [
    {},
    { jsxImportSource: "vemotion-react" },
    { jsxRuntime: "classic" },
    {
      jsxImportSource: "vemotion-react",
      refreshInclude: /Score/,
      refreshExclude: /external/,
    },
  ]) {
    for (const [command, hmr] of [
      ["serve", true],
      ["serve", false],
      ["build", true],
    ]) {
      const a = await make(false, options, command, hmr),
        v = await make(true, options, command, hmr);
      assert.deepEqual(v.oxc, a.oxc);
      assert.deepEqual(v.optimizeDeps.include, a.optimizeDeps.include);
      assert.deepEqual(
        v.optimizeDeps.rolldownOptions.transform?.jsx,
        a.optimizeDeps.rolldownOptions.transform?.jsx,
      );
      for (const file of ["Score.tsx", "external.tsx", "Score.tsx?import"]) {
        const left = await vite.transformWithOxc(code, file, a.oxc),
          right = await vite.transformWithOxc(code, file, v.oxc);
        assert.equal(right.code, left.code);
        assert.equal(right.map?.mappings, left.map?.mappings);
      }
      configurations++;
    }
  }
  console.log(
    configurations +
      " Vite " +
      vite.version +
      " configurations and 36 JSX transforms with maps matched",
  );
  // A complete bundled production build, including JSX from the workspace.
  process.env.NODE_ENV = "production";
  const result = [];
  for (const replacement of [false, true]) {
    await scene(replacement, async ({ root, plugins }) => {
      fs.writeFileSync(path.join(root, "Score.tsx"), code);
      fs.writeFileSync(
        path.join(root, "main.tsx"),
        'import {createRoot} from "react-dom/client";import {Score} from "./Score";createRoot(document.body).render(<Score label="Quiz"/>);',
      );
      const output = await vite.build({
        ...config(root, plugins),
        build: {
          write: false,
          minify: false,
          sourcemap: true,
          rolldownOptions: { input: path.join(root, "main.tsx") },
        },
      });
      const chunks = [output]
        .flat()
        .flatMap((v) => v.output)
        .filter((o) => o.type === "chunk");
      const js = chunks.map((c) => c.code).join("\n");
      assert.match(js, /Quiz/);
      assert.doesNotMatch(
        js,
        /@react-refresh|\$Refresh(Reg|Sig)\$|import\.meta\.hot/,
      );
      const modules = chunks.flatMap((c) =>
        Object.keys(c.modules).map((id) => id.replaceAll("\\", "/")),
      );
      assert.ok(
        modules.some((n) => n.includes("vemotion-react/jsx-runtime.js")),
        JSON.stringify(modules.filter((n) => n.includes("vemotion-react"))),
      );
      assert.ok(
        chunks.some((c) => c.map?.sources.some((n) => n.endsWith("Score.tsx"))),
      );
      result.push(modules.filter((n) => n.includes("vemotion-react/")).sort());
    });
  }
  assert.deepEqual(result[1], result[0]);
  console.log(
    "Two Vite production builds used VPM Emotion, preserved source maps and omitted development hooks",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
