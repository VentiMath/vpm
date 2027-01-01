"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { compile, clean } = require("../platform-types.cjs");

// Reuse the scrollbar's decision matrix for local packs and public URLs.
module.exports = function installed(dir, manager, run) {
  const entry = path.join(dir, "node_modules/vmobile-detect/index.js");
  fs.writeFileSync(
    path.join(dir, "client.mjs"),
    `import Detector from 'vmobile-detect';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
assert.equal(Detector, createRequire(import.meta.url)('vmobile-detect'));
assert.equal(new Detector('Mozilla/5.0 (X11; Linux x86_64)').mobile(),null);
assert.ok(new Detector('Mozilla/5.0 (Linux; Android 10; K)').mobile());`,
  );
  for (const runtime of ["node", "bun"]) {
    run(runtime, ["client.mjs"], dir);
    const env = { VPM_MOBILE_ENTRY: entry };
    run(
      runtime,
      [
        runtime === "node" ? "--test" : "test",
        path.resolve(
          __dirname,
          "../../packages/vmobile-detect/test/gate.test.cjs",
        ),
      ],
      dir,
      env,
    );
    process.stdout.write(
      run(
        runtime,
        [require.resolve("../perfect-scrollbar-conformance/mobile-check.cjs")],
        dir,
        env,
      ),
    );
  }
  const file = path.join(dir, "consumer.mts");
  fs.writeFileSync(
    file,
    `import MobileDetect from 'vmobile-detect';
const detector = typeof window === 'undefined' ? null : new MobileDetect(window.navigator.userAgent);
const result: string | null | undefined = detector?.mobile();
const native: boolean = Boolean(result) || (typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));
// @ts-expect-error a device database is outside the API
detector?.phone();`,
  );
  for (const bundler of [false, true])
    clean(
      compile({
        compilerOptions: {
          noEmit: true,
          strict: true,
          target: "ES2022",
          types: [],
          module: bundler ? "ESNext" : "NodeNext",
          moduleResolution: bundler ? "Bundler" : "NodeNext",
        },
        files: [file],
      }),
    );

  console.log(manager, "installed scrollbar gate and strict types passed");
};
