"use strict";
const { chromium } = require("playwright-core");
const { build } = require("esbuild");
const fs = require("node:fs"),
  path = require("node:path");
const assert = require("node:assert/strict");
async function compile(file, own, mode, extra = []) {
  if (own && process.env.VPM_EDITOR_INSTALL) {
    const dir = process.env.VPM_EDITOR_INSTALL;
    const result = await build({
      absWorkingDir: dir,
      stdin: {
        contents: fs.readFileSync(path.join(__dirname, file), "utf8"),
        resolveDir: dir,
        loader: "jsx",
      },
      write: false,
      format: "iife",
      bundle: true,
      jsx: "automatic",
      metafile: true,
      alias: {
        "@tiptap/react": "vtiptap-react",
        "@tiptap/starter-kit": "vtiptap-starter-kit",
      },
      define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    });
    const inputs = Object.keys(result.metafile.inputs);
    for (const key of inputs) {
      assert.doesNotMatch(
        key,
        /node_modules\/(?:@tiptap\/(?:react|starter-kit)|prosemirror-(?:gapcursor|dropcursor|changeset|inputrules))\//,
      );
    }
    for (const name of [
      "prosemirror-state",
      "prosemirror-model",
      "prosemirror-view",
      "@tiptap/core",
    ]) {
      assert.equal(
        inputs.filter((k) => k.includes("/" + name + "/dist/index.")).length,
        1,
        name,
      );
    }
    for (const name of [
      "vprosemirror-gapcursor",
      "vprosemirror-dropcursor",
      "vtiptap-starter-kit",
      ...extra,
    ])
      assert(
        inputs.some((k) => k.includes("/" + name + "/")),
        name,
      );
    return result.outputFiles[0].text;
  }
  const temp = fs.mkdtempSync(path.join(__dirname, "node_modules/.editor-"));
  try {
    const aliases = {};
    const editable = process.env.VPM_EDITABLE === "1";
    const editing = own && editable && process.env.VPM_EDITING === "1"
      ? require("./editing.cjs") : null;
    if (editing) Object.assign(aliases, editing.aliases());
    if (own && editable) {
      aliases["prosemirror-view"] = "vprosemirror-view";
      extra = [
        ...extra,
        "vprosemirror-view",
        "vtiptap-core",
        "vtiptap-starter-kit",
        ...Object.keys(
          require("../../packages/vtiptap-starter-kit/package.json")
            .dependencies,
        ),
      ];
    }
    if (own) {
      for (const name of [
        "vtiptap-pm",
        "vprosemirror-gapcursor",
        "vprosemirror-dropcursor",
        ...extra,
      ]) {
        const dir = path.resolve(__dirname, "../../packages", name);
        const dest = path.join(temp, "node_modules", name);
        fs.mkdirSync(dest, { recursive: true });
        for (const file of [
          "package.json",
          ...require(dir + "/package.json").files,
        ])
          fs.copyFileSync(path.join(dir, file), path.join(dest, file));
        if (name.startsWith("vtiptap-"))
          aliases["@tiptap/" + name.slice(8)] = name;
      }
    }
    const result = await build({
      absWorkingDir: temp,
      entryPoints: [path.resolve(__dirname, file)],
      write: false,
      alias: aliases,
      format: "iife",
      bundle: true,
      jsx: "automatic",
      metafile: true,
      define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    });
    if (own) {
      if (editable) {
        const modules = Object.keys(result.metafile.inputs);
        if (editing) editing.verify(modules);
        for (const dir of [
          "vtiptap-core",
          "vprosemirror-view",
          editing ? "vprosemirror-model" : "prosemirror-model",
          editing ? "vprosemirror-state" : "prosemirror-state",
        ]) {
          assert.equal(
            modules.filter(
              (k) => k.includes("/" + dir + "/") && /\/index\.m?js$/.test(k),
            ).length,
            1,
            dir,
          );
        }
        assert.ok(
          !modules.some((k) =>
            /node_modules\/(?:@tiptap\/core|prosemirror-view)\//.test(k),
          ),
        );
      }
      for (const key of Object.keys(result.metafile.inputs)) {
        assert.doesNotMatch(
          key,
          /node_modules\/(?:@tiptap\/(pm|react)|prosemirror-(gapcursor|dropcursor|changeset|inputrules))\//,
        );
      }
    }
    return result.outputFiles[0].text;
  } finally {
    fs.rmSync(temp, { force: true, recursive: true });
  }
}
async function compare(file, exercise, extra = []) {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find(fs.existsSync);
  assert.ok(executablePath, "Set CHROME_BIN");
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    for (const mode of ["production", "development"]) {
      let baseline;
      for (const own of [false, true]) {
        const code = await compile(file, own, mode, extra);
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (msg) => {
          if (msg.type() === "error") errors.push(msg.text());
        });
        await page.route("**/*", (r) => r.abort());
        await page.setContent("<!doctype html><body><main></main></body>");
        try {
          await page.addScriptTag({ content: code });
          const actual = await exercise(page, own);
          if (own) assert.deepEqual(actual, baseline);
          else baseline = actual;
          assert.deepEqual(errors, []);
          console.log(
            mode,
            own ? "VPM" : "control",
            Object.keys(actual).length,
            "observations",
          );
        } finally {
          if (errors.length) console.error(errors);
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}
module.exports = { compare };
