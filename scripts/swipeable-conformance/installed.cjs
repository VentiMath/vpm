"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const assert = require("node:assert/strict");

// Shared by the package archive suite and the immutable release checker.
module.exports = function installed(dir, manager, run, installOnly = false) {
  const cwd = dir,
    root = path.resolve(__dirname, "../.."),
    { react } = require("./package.json").dependencies;
  assert.equal(
    require(path.join(cwd, "node_modules/react/package.json")).version,
    react,
  );
  const entry = path.join(cwd, "node_modules/vreact-swipeable"),
    env = { VPM_SWIPEABLE_ENTRY: entry, VPM_REACT_ROOT: cwd };
  // The upstream suite loads generated CommonJS fixtures and snapshots, even
  // in install-only mode. Build them from this consumer before the first run.
  run("bun", [path.join(__dirname, "build.cjs")], root, env);
  fs.writeFileSync(
    path.join(cwd, "consumer.mjs"),
    `import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {createRequire} from 'node:module';import{useSwipeable,LEFT,RIGHT,UP,DOWN}from'vreact-swipeable';assert.equal(useSwipeable,createRequire(import.meta.url)('vreact-swipeable').useSwipeable);function View(){return React.createElement('div',useSwipeable({trackMouse:true}));}assert.equal(renderToStaticMarkup(React.createElement(View)),'<div></div>');assert.deepEqual([LEFT,RIGHT,UP,DOWN],['Left','Right','Up','Down']);`,
  );
  for (const runtime of ["node", "bun"]) {
    run(runtime, ["consumer.mjs"], cwd);
    for (const variant of ["upstream", "vpm"])
      for (const script of ["upstream.cjs", "regressions.cjs"])
        console.log(
          run(
            runtime,
            [path.join(__dirname, script), variant],
            cwd,
            env,
          ).trim(),
        );
  }
  fs.copyFileSync(
    path.join(__dirname, "public-types.tsx"),
    path.join(cwd, "consumer.tsx"),
  );
  for (const resolution of ["NodeNext", "Bundler"]) {
    fs.writeFileSync(
      path.join(cwd, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          exactOptionalPropertyTypes: true,
          noEmit: true,
          jsx: "react-jsx",
          target: "ES2022",
          module: resolution === "Bundler" ? "Preserve" : resolution,
          moduleResolution: resolution,
          lib: ["ES2022", "DOM"],
          types: [],
        },
        files: ["consumer.tsx"],
      }),
    );
    run(
      "node",
      [require("../platform-types.cjs").compiler().path, "-p", "tsconfig.json"],
      cwd,
    );
  }
  if (!installOnly) {
    console.log(
      react,
      run(
        "node",
        [
          path.join(__dirname, "browser.cjs"),
          path.join(__dirname, "node_modules/.vpm-swipeable"),
        ],
        root,
        env,
      ).trim(),
    );
  }
  assert.deepEqual(require(path.join(entry, "package.json")).dependencies, {});
};
