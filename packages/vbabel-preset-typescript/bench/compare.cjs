"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/babel-plugin-utils-conformance/";
const vpm = "vbabel-preset-typescript",
  upstream = "@babel/preset-typescript";
function task(name, source, isTSX = false) {
  const config = {
    babelrc: false,
    configFile: false,
    filename: isTSX ? "row.tsx" : "model.ts",
    sourceMaps: true,
  };
  function transform(side) {
    const load = (name) =>
      require(path.resolve(root, fixture, "node_modules", name));
    const babel = load("@babel/core");
    const preset =
      side === vpm ? require(root).default : load(upstream).default;
    const options = { ...config, presets: [preset] };
    return () => {
      const result = babel.transformSync(source, options);
      return [result.code, result.map.mappings];
    };
  }
  // Digests of [code, mappings] from the pinned control. No second
  // compiler implementation runs in a timed worker.
  const expected = {
    "Type imports and assertions":
      "ed0b0dcaf3c42d40dc4b9663bf3c2e18b2fea1cf066743723846f73ae2f5fb44",
    "Generic TSX component":
      "327daedeb3b058487395911c0e46e720f6993c10f6892278745a32634b8f0d40",
    "Derived parameter properties":
      "faff68239c7a476e1e7ca7134ed15aa1a24af62a9b4c21c8dc3d87497a0d254c",
  };
  return {
    name,
    make: transform,
    validate(output) {
      const digest = require("node:crypto")
        .createHash("sha256")
        .update(JSON.stringify(output))
        .digest("hex");
      assert.equal(digest, expected[name]);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      task(
        "Type imports and assertions",
        "import type { Id } from './ids'; import { use, type Score } from './api';interface Entry {id:Id;value:Score};export const read=(rows:readonly Entry[])=>rows.map(({id,value})=>use(id,value!) satisfies number)",
      ),
      task(
        "Generic TSX component",
        "import React from 'react';import type {Result} from './data';import {Badge} from './view';export const Row=<T extends Result,>({row}:{row:T})=><div><Badge<T> value={row} />{row.name as string}</div>",
        true,
      ),
      task(
        "Derived parameter properties",
        "class Base{constructor(public id:number){}}export class Row extends Base {ready=true;constructor(id:number,readonly name:string,private value=0){super(id)}get display():string{return this.name+this.value}}",
      ),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "index.cjs",
      "../vbabel-plugin-transform-typescript/classes.cjs",
      "../vbabel-plugin-transform-typescript/modules.cjs",
      "../vbabel-plugin-transform-typescript/index.cjs",
      "../vbabel-plugin-transform-modules-commonjs/index.cjs",
      "../vbabel-helper-validator-option/index.cjs",
      "../vbabel-helper-plugin-utils/index.cjs",
      "../vbabel-plugin-syntax-typescript/index.cjs",
      "../vbabel-helper-create-class-features-plugin/index.cjs",
      "../vbabel-helper-create-class-features-plugin/initialize.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
