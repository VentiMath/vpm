"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { createRequire } = require("node:module"),
  { pathToFileURL } = require("node:url");
const { Writable, PassThrough } = require("node:stream");
const pkg = "fast-string-truncated-width";
const entry = process.env.VPM_LEAF_INSTALL
  ? createRequire(
      path.join(process.env.VPM_LEAF_INSTALL, "package.json"),
    ).resolve("v" + pkg)
  : require.resolve("../../packages/vfast-string-truncated-width");
const input = [
  "Install components",
  "✅ Ready",
  "◆  Theme: neutral",
  "← Previous →",
  "café ☕",
  "cafe\u0301",
  "선택",
  "整数π",
  "👩🏿‍🔬",
  "⚙️ Configure",
  "1️⃣  Next",
  "🇺🇸",
  "\x1b[36mSelect\x1b[0m",
  "🧑‍💻",
  "\t",
  "\r\n",
  "\x1b]8;;https://example.org\x07Docs\x1b]8;;\x07",
  "╭──────────────────╮",
  "中文",
  "Αθήνα",
  "• Continue?",
];
async function promptView(prompts, columns) {
  let screen = "";
  const output = Object.assign(
    new Writable({
      write(chunk, encoding, done) {
        screen += chunk.toString();
        done();
      },
    }),
    { columns, rows: 18, isTTY: true },
  );
  prompts.note(
    "Choose a theme for the project. 你好 👩🏿‍🔬\n\x1b[34mComponents\x1b[0m",
    "Astryx",
    { output },
  );
  prompts.log.info("Preparing components …", { output });
  const source = Object.assign(new PassThrough(), {
    isTTY: true,
    setRawMode() {
      return this;
    },
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const chosen = prompts.select({
      message: "Select a theme",
      input: source,
      output,
      signal: controller.signal,
      options: [
        { label: "Neutral • 预览", value: 0 },
        { label: "Ocean 🌊", value: 1 },
      ],
    });
    await new Promise((resolve) => setImmediate(resolve));
    source.write("\x1b[B");
    await new Promise((resolve) => setImmediate(resolve));
    source.write("\r");
    a.equal(await chosen, 1);
    a.match(screen, /Ocean/);
    return screen;
  } finally {
    clearTimeout(timer);
    source.destroy();
    output.end();
  }
}
async function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-prompt-"));
  try {
    const modules = path.join(tmp, "node_modules"),
      load = createRequire(path.join(tmp, "package.json"));
    for (const name of [
      "fast-string-width",
      "fast-wrap-ansi",
      "@clack/prompts",
      "@clack/core",
      "sisteransi",
    ]) {
      fs.cpSync(
        path.join(__dirname, "node_modules", name),
        path.join(modules, name),
        { recursive: true },
      );
    }
    fs.symlinkSync(path.dirname(entry), path.join(modules, pkg), "dir");
    const open = (resolve, name) =>
      import(pathToFileURL(resolve.resolve(name)).href);
    const replaced = createRequire(load.resolve("fast-string-width")).resolve(
      pkg,
    );
    a.equal(fs.realpathSync(replaced), fs.realpathSync(entry));
    for (const name of ["fast-wrap-ansi", "@clack/prompts"])
      a.equal(
        createRequire(load.resolve(name)).resolve("fast-string-width"),
        load.resolve("fast-string-width"),
      );
    const base = (await open(require, pkg)).default,
      own = require(entry);
    const probe = "\x1b[1mA\x1b[0mXYZ",
      one = { limit: 1, ellipsis: "…" };
    a.equal(base(probe, one).index, -Infinity);
    a.equal(own(probe, one).index, 4);
    a.equal(base("x界!", { limit: 2 }).width, 2);
    a.equal(own("x界!", { limit: 2 }).width, 1);
    let measures = 0,
      wraps = 0,
      limits = 0;
    const original = (await open(require, "fast-string-width")).default,
      candidate = (await open(load, "fast-string-width")).default;
    for (const left of input)
      for (const right of input)
        for (const widths of [
          {},
          {
            controlWidth: 2,
            emojiWidth: 4,
            regularWidth: 3,
            tabWidth: 1,
            wideWidth: 5,
          },
          { tabWidth: 0, emojiWidth: 1, wideWidth: 1 },
        ]) {
          const text = left + " / " + right;
          a.equal(
            candidate(text, widths),
            original(text, widths),
            JSON.stringify([text, widths]),
          );
          measures++;
        }
    for (const text of ["", "Astryx", "Install components?", "A".repeat(128)])
      for (let limit = 0; limit < 48; limit++)
        for (const ellipsis of ["", "…", "..."]) {
          a.deepEqual(
            own(text, { limit, ellipsis }),
            base(text, { limit, ellipsis }),
          );
          limits++;
        }
    const wrap = (await open(require, "fast-wrap-ansi")).wrapAnsi,
      wrapped = (await open(load, "fast-wrap-ansi")).wrapAnsi;
    for (const label of input)
      for (const width of [12, 24, 42, 80])
        for (const hard of [true, false]) {
          const text = "Install " + label + " for this project? " + label;
          a.equal(wrapped(text, width, { hard }), wrap(text, width, { hard }));
          wraps++;
        }
    const prompts = await open(require, "@clack/prompts"),
      replacement = await open(load, "@clack/prompts");
    for (const cols of [26, 42, 80])
      a.equal(
        await promptView(replacement, cols),
        await promptView(prompts, cols),
      );
    console.log(
      measures,
      "widths,",
      limits,
      "ASCII limits,",
      wraps,
      "wraps and 3 interactive Clack screens match. Two corrected prefix cases verified.",
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
