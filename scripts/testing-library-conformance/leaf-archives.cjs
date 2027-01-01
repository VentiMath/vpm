"use strict";
// Exercise a Testing Library package and its local dependencies only through packed entry points.
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const name = process.argv[2];
assert.match(name, /^v[a-z][a-z0-9-]+$/);
const source = path.resolve(__dirname, "../../packages", name);
const control = path.resolve(process.argv[3]);
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), name + "-"));
function run(bin, args, cwd = scratch) {
  return execFileSync(bin, args, {
    cwd,
    timeout: 120000,
    encoding: "utf8",
    env: {
      ...process.env,
      npm_config_cache: scratch + "/npm-cache",
      BUN_INSTALL_CACHE_DIR: scratch + "/bun-cache",
    },
  });
}
try {
  const dependencies = {};
  // Require local archives for the complete dependency set. No registry fallback.
  const edges = {
    "vastryxdesign-cli": ["vcommander", "vbabel-parser", "vzod"],
    "vmagic-string": ["vsourcemap-codec"],
    "vestree-walker": ["vestree-types"],
    "vjsdom": ["vacemir-cssom", "vasamuzakjp-dom-selector", "vcss-escape", "vcssstyle", "vparse5"],
    "vws": [],
    "vparse5": ["ventities"],
    "vvitejs-plugin-react": [],
    "vimmutable": [],
    "vcolorjs-io": [],
    "vbufbuild-protobuf": [],
    "vrxjs": [],
    "vrolldown-pluginutils": [],
    "vdetect-libc": [],
    "vbabel-core": ["vbabel-code-frame", "vbabel-generator", "vbabel-helper-compilation-targets", "vbabel-helpers", "vbabel-parser", "vbabel-template", "vbabel-traverse", "vbabel-types", "vsemver"],
    "vbabel-helpers": ["vbabel-parser"],
    "vbabel-traverse": ["vbabel-helper-globals", "vbabel-types"],
    "vbabel-generator": ["vgen-mapping", "vtrace-mapping"],
    "vgen-mapping": ["vtrace-mapping", "vsourcemap-codec"],
    "vtrace-mapping": ["vresolve-uri", "vsourcemap-codec"],
    "vbabel-helper-compilation-targets": ["vbrowserslist", "vsemver"],
    "vbrowserslist": ["vbaseline-browser-mapping", "vcaniuse-lite", "velectron-to-chromium", "vnode-releases"],
    "vjscodeshift": ["vrecast"],
    "vbabel-helper-globals": [],
    "vbabel-types": ["vbabel-helper-string-parser", "vbabel-helper-validator-identifier"],
    "vbabel-compat-data": [],
    "vbabel-template": ["vbabel-code-frame", "vbabel-types"],
    "vbabel-code-frame": ["vjs-tokens", "vpicocolors", "vbabel-helper-validator-identifier"],
    "vrecast": ["vast-types"],
    "vast-types": [],
    "vbabel-preset-flow": ["vbabel-helper-plugin-utils", "vbabel-plugin-transform-flow-strip-types"],
    "vbabel-plugin-transform-flow-strip-types": ["vbabel-helper-plugin-utils", "vbabel-plugin-syntax-flow"],
    "vbabel-plugin-syntax-flow": ["vbabel-helper-plugin-utils"],
    "vwrite-file-atomic": ["vsignal-exit"],
    "vbabel-register": ["vclone-deep", "vfind-cache-dir", "vpirates", "vsource-map-support"],
    "vsource-map-support": ["vsource-map"],
    "vsource-map": ["vsource-map-js"],
    "vfind-cache-dir": ["vpkg-dir"],
    "vclone-deep": ["vis-plain-object", "vkind-of", "vshallow-clone"],
    "vshallow-clone": ["vkind-of"],
    "vis-plain-object": ["visobject"],
    "vbabel-preset-typescript": ["vbabel-helper-plugin-utils", "vbabel-helper-validator-option", "vbabel-plugin-transform-modules-commonjs", "vbabel-plugin-transform-typescript"],
    "vbabel-plugin-transform-typescript": ["vbabel-helper-create-class-features-plugin", "vbabel-helper-plugin-utils", "vbabel-plugin-syntax-typescript"],
    "vbabel-plugin-transform-private-methods": ["vbabel-helper-create-class-features-plugin", "vbabel-helper-plugin-utils"],
    "vbabel-plugin-transform-class-properties": ["vbabel-helper-create-class-features-plugin", "vbabel-helper-plugin-utils"],
    "vbabel-helper-create-class-features-plugin": ["vbabel-helper-annotate-as-pure", "vbabel-helper-member-expression-to-functions", "vbabel-helper-optimise-call-expression", "vbabel-helper-replace-supers"],
    "vbabel-helper-replace-supers": ["vbabel-helper-member-expression-to-functions", "vbabel-helper-optimise-call-expression"],
    "vbabel-helper-member-expression-to-functions": ["vbabel-helper-skip-transparent-expression-wrappers"],
    "vbabel-plugin-transform-modules-commonjs": ["vbabel-helper-plugin-utils", "vbabel-helper-module-transforms"],
    "vbabel-helper-module-transforms": ["vbabel-helper-validator-identifier", "vbabel-helper-module-imports"],
    "vbabel-helper-module-imports": ["vbabel-helper-validator-identifier"],
    "vbabel-plugin-transform-nullish-coalescing-operator": ["vbabel-helper-plugin-utils"],
    "vbabel-plugin-transform-optional-chaining": ["vbabel-helper-plugin-utils", "vbabel-helper-skip-transparent-expression-wrappers"],
    "vbabel-plugin-syntax-typescript": ["vbabel-helper-plugin-utils"],
    "vbabel-plugin-syntax-jsx": ["vbabel-helper-plugin-utils"],
    "vnative-run": ["vbplist-parser", "vini", "vplist"],
    "vopen": ["vis-wsl"],
    "vis-wsl": ["vis-inside-container"],
    "vis-inside-container": ["vis-docker"],
    "vprompts": ["vkleur", "vsisteransi", "vstring-width"],
    "vionic-cli-framework-output": ["vionic-utils-terminal"],
    "vionic-utils-subprocess": ["vcross-spawn", "vionic-utils-array", "vionic-utils-fs", "vionic-utils-process", "vionic-utils-stream"],
    "vcross-spawn": ["vpath-key", "vshebang-command"],
    "vshebang-command": ["vshebang-regex"],
    "vionic-utils-process": ["vionic-utils-object"],
    "vionic-utils-terminal": ["vsignal-exit", "vslice-ansi", "vstring-width", "vstrip-ansi", "vuntildify", "vwrap-ansi"],
    "vionic-utils-fs": ["vfs-extra"],
    "vfs-extra": ["vjsonfile"],
    vyauzl: ["vbuffer-crc32", "vfd-slicer"],
    "vfd-slicer": ["vpend"],
    velementtree: ["vsax"],
    vxml2js: ["vsax", "vxmlbuilder"],
    vsax: ["vsaxes"],
    vplist: ["vxmldom", "vxmlbuilder"],
    vxmlbuilder: ["vxmlchars"],
    vxmldom: ["vsaxes"],
    vmsw: ["vmswjs-interceptors", "vstatuses"],
    vyargs: ["vcliui", "vescalade", "vy18n", "vyargs-parser"],
    vcliui: ["vstring-width", "vstrip-ansi", "vwrap-ansi"],
    "vinquirer-confirm": ["vinquirer-core", "vinquirer-type"],
    "vinquirer-core": [
      "vcli-width", "vinquirer-ansi", "vinquirer-figures", "vinquirer-type",
      "vmute-stream", "vsignal-exit", "vstring-width", "vwrap-ansi", "vyoctocolors-cjs",
    ],
    "vwrap-ansi": ["vfast-wrap-ansi", "vstring-width", "vstrip-ansi"],
    "vslice-ansi": ["vansi-styles", "vstring-width", "vstrip-ansi"],
    "vstring-width": ["vstrip-ansi", "vget-east-asian-width"],
    "vclack-prompts": ["vclack-core", "vfast-wrap-ansi", "vsisteransi", "vfast-string-width"],
    "vclack-core": ["vfast-wrap-ansi", "vsisteransi", "vfast-string-width"],
    "vfast-wrap-ansi": ["vfast-string-width", "vstrip-ansi"],
    "vfast-string-width": ["vfast-string-truncated-width"],
    "vfast-string-truncated-width": ["vget-east-asian-width"],
    "vsync-child-process": ["vsync-message-port"],
    "vsupports-color": ["vhas-flag"],
    "venhanced-resolve": ["vtapable"],
    vpostcss: ["vsource-map-js"],
    vtinyglobby: ["vfdir", "vpicomatch"],
    vfdir: ["vpicomatch"],
    vpicomatch: ["vminimatch"],
    vminimatch: ["vbrace-expansion"],
    "vbrace-expansion": ["vbalanced-match"],
    "vtesting-library-react": ["vtesting-library-dom"],
    "vopen-draft-logger": ["vis-node-process", "voutvariant"],
    "vtesting-library-dom": ["vdom-accessibility-api", "varia-query"],
    "vtough-cookie": ["vtldts"],
    "vtldts": ["vtldts-core"],
    "vdata-urls": ["vwhatwg-url","vwhatwg-mimetype"],
    "vhtml-encoding-sniffer": ["vexodus-bytes"],
    "vasamuzakjp-dom-selector": ["vasamuzakjp-nwsapi", "vcss-tree", "vbidi-js"],
    "vasamuzakjp-nwsapi": ["vcss-tree"],
    "vacemir-cssom": ["vcssstyle"],
    vcssstyle: [
      "vcss-tree",
      "vcsstools-css-syntax-patches-for-csstree",
      "vasamuzakjp-css-color",
    ],
    "vcss-tree": ["vcsstools-css-tokenizer", "vmdn-data"],
    "vasamuzakjp-css-color": [
      "vcsstools-css-parser-algorithms",
      "vcsstools-css-tokenizer",
      "vcsstools-css-calc",
      "vcsstools-color-helpers",
      "vcsstools-css-color-parser",
    ],
    "vcsstools-css-color-parser": [
      "vcsstools-css-parser-algorithms",
      "vcsstools-css-tokenizer",
      "vcsstools-css-calc",
      "vcsstools-color-helpers",
    ],
    "vcsstools-color-helpers": ["vcss-color-keywords"],
    "vcsstools-css-calc": [
      "vcsstools-css-parser-algorithms",
      "vcsstools-css-tokenizer",
    ],
    "vcsstools-css-parser-algorithms": ["vcsstools-css-tokenizer"],
    "vheaders-polyfill": ["vset-cookie-parser"],
    "vto-regex-range": ["vis-number"],
    vsaxes: ["vxmlchars"],
    "vw3c-xmlserializer": ["vxmlchars"],
    "vpretty-format": ["vansi-styles"],
    "vstrip-indent": ["vmin-indent"],
    "vtesting-library-jest-dom": ["vredent"],
    vredent: ["vstrip-indent", "vindent-string"],
  };
  const inputs = new Set();
  function visit(pkg) {
    for (const dep of edges[pkg] ?? []) visit(dep);
    inputs.add(pkg);
  }
  visit(name);
  // A consumer can exercise sibling packages together without creating
  // a dependency between them in either published manifest.
  for (const sibling of process.argv.slice(4)) {
    assert.match(sibling, /^v[a-z][a-z0-9-]+$/);
    visit(sibling);
  }
  for (const entry of inputs) {
    const folder = path.join(path.dirname(source), entry);
    const [pack] = JSON.parse(
      run("npm", ["pack", "--json", "--ignore-scripts", folder]),
    );
    const meta = require(folder + "/package.json");
    assert.equal(pack.name, entry);
    assert.equal(pack.version, meta.version);
    assert.deepEqual(
      pack.files.map((f) => f.path).sort(),
      (entry === "vcss-color-keywords"
        ? [
            "index.cjs",
            "index.mjs",
            "index.d.mts",
            "index.d.cts",
            "index.json",
            "LICENSE",
            "PROVENANCE.json",
            "README.md",
            "package.json",
          ]
        : [
            // npm includes these automatically, even for type-only packages.
            ...["LICENSE", "README.md"].filter(file => !meta.files.includes(file)),
            ...meta.files.flatMap(file => file.includes("*")
              ? fs.globSync(file, { cwd: folder })
              : [file]),
            "package.json",
          ]
      ).sort(),
    );
    const expected =
      entry === "vvitejs-plugin-react" ? {vite: "^8.0.0"} :
      entry === "vjscodeshift" || entry === "vbabel-template" ? { "@babel/parser": "^7.29.0" } :
      entry === "vbabel-register" ? { "@babel/core": "^7.0.0-0" } : entry === "vtesting-library-react"
        ? { react: "^19.3.0", "react-dom": "^19.3.0" }
        : {};
    for (const dep of edges[entry] ?? []) {
      expected[dep] = require(
        path.join(path.dirname(folder), dep, "package.json"),
      ).version;
    }
    assert.deepEqual(
      {
        ...meta.dependencies,
        ...meta.optionalDependencies,
        ...meta.peerDependencies,
      },
      expected,
    );
    dependencies[entry] = "file:../" + pack.filename;
    console.log(entry, pack.size, "bytes");
  }
  if (name === "vtesting-library-react") {
    // Supply React and its types as consumer peers from the pinned fixture.
    // Repack locally so the install stays offline and never loads workspace peers.
    for (const peer of [
      "react",
      "react-dom",
      "scheduler",
      "@types/react",
      "@types/react-dom",
      "csstype",
    ]) {
      const dir = path.join(__dirname, "react-control/node_modules", peer);
      const [pack] = JSON.parse(
        run("npm", ["pack", "--json", "--ignore-scripts", dir]),
      );
      assert.equal(pack.name, peer);
      dependencies[peer] = "file:../" + pack.filename;
    }
  }
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    const npm = manager === "npm",
      lock = dir + (npm ? "/package-lock.json" : "/bun.lock");
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        dependencies,
        // A direct local tarball alone does not resolve the nested semver
        // request on Bun with an empty cache. Pin that edge offline as well.
        overrides:
          !npm && inputs.size > 1
            ? Object.fromEntries(
                Object.entries(dependencies).filter(([pkg]) => pkg !== name),
              )
            : undefined,
      }),
    );
    const flags = [
      "--offline",
      "--ignore-scripts",
      ...(npm ? ["--no-audit", "--no-fund"] : []),
    ];
    run(manager, ["install", ...flags], dir);
    const before = fs.readFileSync(lock);
    run(
      manager,
      [...(npm ? ["ci"] : ["install", "--frozen-lockfile"]), ...flags],
      dir,
    );
    assert.deepEqual(before, fs.readFileSync(lock));
    require("./installed.cjs")(name, dir, control, manager);
  }
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
