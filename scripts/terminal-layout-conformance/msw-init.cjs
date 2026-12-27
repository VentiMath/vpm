"use strict";
// Run optionally with unpacked MSW and picocolors controls. No worker runs
// and no application checkout participates in these temporary projects.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { candidate, load } = require("./callers.cjs");
const { capture, fixture, patched } = require("./inquirer.cjs");
const root = path.resolve(process.argv[2]),
  colorsRoot = path.resolve(process.argv[3]);
assert.equal(require(path.join(root, "package.json")).version, "2.7.5");
assert.equal(require(path.join(colorsRoot, "package.json")).version, "1.1.1");
const worker = fs.readFileSync(path.join(root, "lib/mockServiceWorker.js"));
const control = fixture("@inquirer/confirm").default;
const alternate = patched({
  "yoctocolors-cjs": candidate("vyoctocolors-cjs"),
  "@inquirer/figures": candidate("vinquirer-figures"),
  "@inquirer/ansi": candidate("vinquirer-ansi"),
  "mute-stream": candidate("vmute-stream"),
  "cli-width": candidate("vcli-width"),
});
async function execute(confirm, colors, width, input) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-msw-init-"));
  const file = path.join(cwd, "package.json"),
    dir = path.join(cwd, "public");
  try {
    const project = { private: true, msw: { workerDirectory: ["old"] } };
    fs.writeFileSync(file, JSON.stringify(project));
    let pending;
    const init = load(path.join(root, "cli/init.js"), {
      picocolors: colors,
      "./invariant": load(path.join(root, "cli/invariant.js"), {
        picocolors: colors,
      }),
      "@inquirer/confirm": {
        default(config) {
          assert.equal(config.theme.prefix, colors.yellowBright("?"));
          assert.equal(
            config.message,
            'Do you wish to save "public" as the worker directory?',
          );
          pending = capture(confirm, width, input, false, config);
          return pending.then((result) => result.answer);
        },
      },
    });
    await init({ cwd, _: ["init", dir] });
    assert.ok(pending);
    const result = await pending;
    // The CLI resolves its copy operation before updating the manifest.
    await new Promise((resolve) => setImmediate(resolve));
    const manifest = fs.readFileSync(file, "utf8");
    if (input !== "n") project.msw.workerDirectory.push("public");
    assert.deepEqual(JSON.parse(manifest), project);
    assert.deepEqual(
      fs.readFileSync(path.join(dir, "mockServiceWorker.js")),
      worker,
    );
    return { manifest, ...result };
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}
async function main() {
  let compared = 0;
  for (const enabled of [false, true]) {
    const colors = require(colorsRoot).createColors(enabled);
    for (const width of [12, 80])
      for (const input of ["y", "n", ""]) {
        const expected = await execute(control, colors, width, input);
        assert.deepEqual(
          await execute(alternate, colors, width, input),
          expected,
        );
        compared++;
      }
  }
  console.log({ compared });
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
