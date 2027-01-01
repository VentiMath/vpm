"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { scene, config, plugin } = require("./scene.cjs");
const { loadBuild } = require("./filter-host.cjs");
function shape(x) {
  return JSON.stringify(x, (_, v) =>
    v instanceof RegExp ? [v.source, v.flags] : v,
  );
}
function records(f) {
  const fields = [
    f.id(/\.tsx$/, { cleanUrl: true }),
    f.or(f.moduleType("js"), f.moduleType("tsx")),
    f.code("Panel"),
    f.importerId("entry"),
    f.query("raw", false),
    f.queries({ v: /^2$/, flag: true }),
  ];
  return [
    [f.exclude(f.id(/node_modules/)), f.include(f.and(...fields))],
    [f.include(f.not(f.or(...fields)))],
    ...fields.map((t) => [f.include(t)]),
    [f.exclude(f.code(/unused/))],
  ];
}
function compareFilters(old, own) {
  const expected = records(old),
    actual = records(own);
  a.equal(shape(actual), shape(expected));
  let calls = 0;
  for (const ext of ["js", "tsx", "ts", "css", "jsx", ""]) {
    for (const dir of ["src", "node_modules", ""]) {
      for (const suffix of [
        "",
        "?raw",
        "?flag&v=2",
        "?v=2&flag",
        "?v=3",
        "?v=1&v=2&flag",
        "?raw#x",
        "#section",
      ]) {
        for (const code of ["export const Panel = 1", "unused"]) {
          for (const parent of ["entry", "other", undefined]) {
            const args = [code, dir + "/score." + ext + suffix, ext, parent];
            for (let i = 0; i < expected.length; i++) {
              a.equal(
                own.interpreter(actual[i], ...args),
                old.interpreter(expected[i], ...args),
              );
              calls++;
            }
          }
        }
      }
    }
  }
  for (const p of [
    ".",
    "/@react-refresh",
    "\0virtual:entry",
    "**/*.js",
    "[a]a+b?",
    "@react/refresh\\(x)",
    "*.{jsx,tsx}",
  ]) {
    for (const fn of ["exactRegex", "prefixRegex", "wordRegex"])
      a.equal(shape(own[fn](p, "i")), shape(old[fn](p, "i")));
  }
  const patterns = [
    /\.tsx?$/,
    /\/node_modules\//,
    /^\0virtual:foo$|^other$/,
    /a\$$/,
    /a\\$/,
    /[\]$]x$/i,
    /foo($|\?)/,
    /tsx$/g,
    "*.ts",
    "**/*.jsx",
  ];
  a.equal(
    shape(own.makeIdFiltersToMatchWithQuery(patterns)),
    shape(old.makeIdFiltersToMatchWithQuery(patterns)),
  );
  if (process.env.VPM_SOURCE_LIST) {
    const files = fs.readFileSync(process.env.VPM_SOURCE_LIST, "utf8").trim().split("\n");
    const rules = (f) => [
      [f.include(f.id(/\.[jt]sx?$/, { cleanUrl: true }))],
      [f.exclude(f.id(/\.test\./)), f.include(f.id(/\.tsx$/, { cleanUrl: true }))],
      [f.include(f.id(/\.s?css$/, { cleanUrl: true }))],
    ];
    const aRules = rules(old), bRules = rules(own);
    let count = 0;
    for (const file of files) {
      for (const query of ["", "?import", "?raw", "?direct"]) {
        for (let i = 0; i < aRules.length; i++) {
          const id = "/" + file + query;
          a.equal(own.interpreter(bRules[i], "", id), old.interpreter(aRules[i], "", id));
          count++;
        }
      }
    }
    console.log(count, "application path filter decisions matched");
  }
  for (const api of [old, own]) {
    const expr = api.id(/file/g);
    const results = [1, 2, 3, 4].map(() =>
      api.exprInterpreter(expr, "", "file"),
    );
    a.deepEqual(
      results,
      api === old ? [true, false, true, false] : [true, true, true, true],
    );
  }
  console.log(
    calls,
    "Rolldown decisions matched. Repeated global pattern checked separately.",
  );
}
const source =
  'export function Panel({label}:{label:string}) {return <label css={{color:"orange"}}>{label}</label>}';
async function exercise(build, root, plugins) {
  const { vite, react } = build,
    transforms = [];
  for (const command of ["build", "serve"]) {
    process.env.NODE_ENV = command === "build" ? "production" : "development";
    const options = await vite.resolveConfig(
      {
        root,
        configFile: false,
        logLevel: "silent",
        plugins: react({ jsxImportSource: "vemotion-react" }),
      },
      command,
    );
    for (const file of [
      "Panel.tsx",
      "Panel.tsx?unit=1",
      "Panel.jsx?x=2",
      "node_modules/Panel.tsx",
    ]) {
      const x = await vite.transformWithOxc(
        file.includes("jsx") ? source.replace(":{label:string}", "") : source,
        file,
        options.oxc,
      );
      transforms.push([x.code, x.map?.mappings]);
    }
  }
  const hits = [],
    tsx = [];
  const observer = {
    name: "observe-filters",
    enforce: "pre",
    transform: {
      filter: {
        id: { include: /Panel\.tsx(?:\?.*)?$/, exclude: /skip/ },
        code: { include: "Panel", exclude: /ignore/ },
        moduleType: ["tsx", "jsx", "js"],
      },
      handler(_code, id) {
        hits.push(path.basename(id));
        return null;
      },
    },
  };
  process.env.NODE_ENV = "production";
  const result = await vite.build({
    ...config(root, [
      ...plugins,
      {
        name: "only-tsx",
        enforce: "pre",
        transform: {
          filter: { id: /\/Panel\.tsx/, moduleType: ["tsx"] },
          handler(_code, id) {
            tsx.push(path.basename(id));
          },
        },
      },
      observer,
    ]),
    build: {
      minify: false,
      write: false,
      sourcemap: true,
      rolldownOptions: { input: path.join(root, "entry.tsx") },
    },
  });
  const chunks = [result]
    .flat()
    .flatMap((x) => x.output)
    .filter((x) => x.type === "chunk");
  const js = chunks.map((x) => x.code).join("\n");
  a.match(js, /Scoreboard/);
  a.ok(
    chunks.some((x) =>
      Object.keys(x.modules).some((k) =>
        k.includes("vemotion-react/jsx-runtime"),
      ),
    ),
  );
  a.ok(chunks.some((x) => x.map?.sources.some((k) => k.endsWith("Panel.tsx"))));
  a.deepEqual(tsx, ["Panel.tsx"]);
  a.deepEqual(hits.sort(), ["Panel.tsx", "Panel.tsx?unit=1"]);
  return { transforms, js, hits };
}
async function run() {
  const ctrl = await loadBuild(false);
  try {
    const v = await loadBuild(true);
    try {
      compareFilters(ctrl.filters, v.filters);
      await scene(true, async ({ root, plugins }) => {
        for (const [file, data] of Object.entries({
          "Panel.tsx": source,
          "skipPanel.tsx": source,
          "ignorePanel.tsx": source + "// ignore",
          "entry.tsx":
            'import {Panel} from "./Panel.tsx";import {Panel as B} from "./Panel.tsx?unit=1";import "./skipPanel.tsx";import "./ignorePanel.tsx";document.title="Scoreboard";console.log(Panel,B)',
        }))
          fs.writeFileSync(path.join(root, file), data);
        const old = await exercise(ctrl, root, plugins);
        const app = await plugin(true);
        const next = await exercise(
          v,
          root,
          app({ jsxImportSource: "vemotion-react" }),
        );
        a.deepEqual(next, old);
      });
      console.log(
        "Vite builds with VPM React and Emotion matched. Eight upstream React transforms and maps matched.",
      );
    } finally {
      v.clean();
    }
  } finally {
    ctrl.clean();
  }
}
run().catch((e) => {
  console.error(
    e.message.slice(0, 500),
    e.stack
      ?.split("\n")
      .filter((x) => x.startsWith("    at"))
      .slice(0, 3),
  );
  process.exitCode = 1;
});
