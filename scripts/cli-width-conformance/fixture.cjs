"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { createRequire } = require("node:module"),
  { pathToFileURL } = require("node:url");
const { Writable, PassThrough } = require("node:stream");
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

// Keep each candidate in its own module tree. Third-party imports keep
// their original spelling while VPM dependencies resolve by their v names.
const open = (load, name) => import(pathToFileURL(load.resolve(name)).href);
async function withStack(names, check) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-prompt-"));
  try {
    const modules = path.join(tmp, "node_modules");
    const load = createRequire(path.join(tmp, "package.json"));
    const resolve = (name) =>
      process.env.VPM_LEAF_INSTALL
        ? createRequire(
            path.join(process.env.VPM_LEAF_INSTALL, "package.json"),
          ).resolve("v" + name)
        : require.resolve(
            path.resolve(__dirname, "../../packages", "v" + name),
          );
    // Materialize a complete consumer tree. A symlink to the root alone
    // depends on whether the runtime resolves imports at the link or target.
    const copied = new Set();
    function install(alias, file) {
      if (copied.has(alias)) return;
      copied.add(alias);
      const dir = path.dirname(file);
      const manifest = JSON.parse(
        fs.readFileSync(path.join(dir, "package.json")),
      );
      const dest = path.join(modules, alias);
      fs.mkdirSync(dest, { recursive: true });
      // Copy the public entry files only, never workspace node_modules.
      for (const item of ["package.json", ...manifest.files]) {
        for (const part of fs.globSync(item, { cwd: dir })) {
          fs.cpSync(path.join(dir, part), path.join(dest, part), {
            recursive: true,
          });
        }
      }
      a.deepEqual(fs.readFileSync(load.resolve(alias)), fs.readFileSync(file));
      for (const dep of Object.keys(manifest.dependencies ?? {})) {
        install(dep, createRequire(file).resolve(dep));
      }
    }
    const packages = [
      "@clack/prompts",
      "@clack/core",
      "sisteransi",
      "fast-wrap-ansi",
      "fast-string-width",
    ];
    for (const name of new Set([...packages, ...names])) {
      const target = path.join(modules, name);
      if (names.includes(name)) {
        install(name, resolve(name));
      } else
        fs.cpSync(path.join(__dirname, "node_modules", name), target, {
          recursive: true,
        });
    }
    const edge = (from, to) =>
      a.equal(
        fs.realpathSync(createRequire(load.resolve(from)).resolve(to)),
        fs.realpathSync(load.resolve(to)),
        from + " -> " + to,
      );
    edge("@clack/core", "fast-wrap-ansi");
    edge("@clack/prompts", "fast-wrap-ansi");
    edge("@clack/prompts", "fast-string-width");
    if (!names.includes("fast-wrap-ansi"))
      edge("fast-wrap-ansi", "fast-string-width");
    if (names.includes("fast-string-truncated-width"))
      edge("fast-string-width", "fast-string-truncated-width");
    const screens = async (widths) => {
      const original = await open(require, "@clack/prompts"),
        candidate = await open(load, "@clack/prompts");
      for (const cols of widths)
        a.equal(
          await promptView(candidate, cols),
          await promptView(original, cols),
          "terminal " + cols,
        );
    };
    await check({ load, screens });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
module.exports = { withStack, open, input };
