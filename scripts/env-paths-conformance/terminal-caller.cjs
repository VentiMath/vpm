"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { createRequire } = require("node:module");
const assert = require("node:assert/strict");
const cap = createRequire(require.resolve("@capacitor/cli"));
const terminal = cap.resolve("@ionic/utils-terminal");
const format = createRequire(terminal).resolve("./format");
const expand = createRequire(format).resolve("untildify");
const colors = cap.resolve("./colors"),
  cli = cap.resolve("./common");
const kleur = createRequire(colors).resolve("kleur");
const references = { color: require(kleur), expand: require(expand) };
function directory(name) {
  return process.env.VPM_LEAF_INSTALL
    ? path.resolve(process.env.VPM_LEAF_INSTALL, "node_modules", name)
    : path.resolve(__dirname, "../../packages", name);
}
// Reload the actual CLI and formatter modules on each pass. The reference and
// replacement never share an already-bound style or path helper.
async function sample(root, api, enabled) {
  const seen = { styles: 0, paths: 0 };
  api.color.enabled = enabled;
  require.cache[kleur].exports = new Proxy(api.color, {
    get(obj, k) {
      if (typeof obj[k] === "function") seen.styles++;
      return obj[k];
    },
  });
  require.cache[expand].exports = (s) => {
    seen.paths++;
    return api.expand(s);
  };
  for (const key of [terminal, format, colors, cli]) delete require.cache[key];
  const { checkWebDir } = require(cli);
  const palette = require(colors).default;
  const { expandPath, prettyPath } = require(terminal);
  const webDirAbs = path.join(root, "build"),
    app = {
      extConfig: {},
      webDir: "build",
      webDirAbs,
      extConfigName: "capacitor.config.json",
    };
  const out = [];
  try {
    out.push(await checkWebDir({ app }));
    assert.match(out[0], /Could not find the web assets directory/);
    assert.equal(out[0].includes("\x1b["), enabled);
    fs.mkdirSync(webDirAbs);
    out.push(await checkWebDir({ app }));
    assert.match(out[1], /index.html/);
    fs.writeFileSync(path.join(webDirAbs, "index.html"), "<main></main>");
    assert.equal(await checkWebDir({ app }), null);
    assert.ok(seen.paths >= 2 && seen.styles >= 6);
    for (const s of [
      "~",
      "~/build",
      "~/projects/../build",
      "./build",
      "../public",
      "~unrelated/build",
    ]) {
      out.push(expandPath(s), prettyPath(s));
    }
    for (const paint of [
      ...Object.values(palette.log),
      palette.strong,
      palette.success,
      palette.failure,
      palette.weak,
      palette.input,
      palette.ancillary,
    ]) {
      out.push(
        paint("Sync ios"),
        paint("android " + palette.strong("build") + "\nwebDir"),
      );
    }
    return out;
  } finally {
    fs.rmSync(webDirAbs, { recursive: true, force: true });
    require.cache[kleur].exports = references.color;
    require.cache[expand].exports = references.expand;
  }
}
async function compare(changes) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-capacitor-web-"));
  try {
    for (const enabled of [true, false]) {
      const expected = await sample(root, references, enabled);
      const actual = await sample(root, { ...references, ...changes }, enabled);
      assert.deepEqual(actual, expected);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
module.exports = { compare, directory };
