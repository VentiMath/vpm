"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/vite-react-conformance/";
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "@vitejs/plugin-react",
  vpm = "vvitejs-plugin-react";
const { plugin } = source("./scene.cjs");
const options = { jsxImportSource: "vemotion-react" };
const code =
  'import {useState} from "react";export function Score({label}: {label:string}){const [n,setN]=useState(1);return <button css={{color:"purple"}} onClick={()=>setN(n+1)}>{label} {n}</button>}';
const cases = [
  {
    name: "Create plugin set",
    async make(side) {
      const factory = await plugin(side === vpm);
      return () => factory(options);
    },
    validate(set) {
      assert.ok(set.some((x) => x.config));
    },
  },
  ...["serve", "build"].map((command) => ({
    name:
      command === "serve"
        ? "Resolve development config"
        : "Resolve build config",
    async: true,
    async make(side) {
      const vite = source("vite"),
        factory = await plugin(side === vpm);
      return () =>
        vite.resolveConfig(
          {
            root,
            configFile: false,
            envFile: false,
            logLevel: "silent",
            plugins: [factory(options)],
          },
          command,
        );
    },
    validate(result) {
      assert.equal(result.oxc.jsx.importSource, options.jsxImportSource);
      assert.equal(result.oxc.jsx.refresh, command === "serve");
    },
  })),
  {
    name: "Configured Oxc TSX transform",
    async: true,
    async make(side) {
      const vite = source("vite"),
        factory = await plugin(side === vpm);
      const config = await vite.resolveConfig(
        {
          root,
          configFile: false,
          envFile: false,
          logLevel: "silent",
          plugins: [factory(options)],
        },
        "serve",
      );
      return () => vite.transformWithOxc(code, "Score.tsx", config.oxc);
    },
    validate(result) {
      assert.match(result.code, /vemotion-react\/jsx-dev-runtime/);
      assert.match(result.code, /\$RefreshReg\$/);
      assert.ok(result.map.mappings);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "index.mjs",
      "runtime.mjs",
      base + "package-lock.json",
      base + "scene.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
