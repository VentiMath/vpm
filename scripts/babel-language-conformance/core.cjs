"use strict";
const { folder, tsx, samples } = require("./examples.cjs");
const core = require(folder("vbabel-core")),
  ref = require("@babel/core");
const { parse } = require("@babel/parser");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const refresh = require(folder("vreact-refresh") + "/index.cjs");
const { createClassFeaturePlugin, FEATURES } = require(
  folder("vbabel-helper-create-class-features-plugin"),
);
const { TraceMap, originalPositionFor } = require(folder("vtrace-mapping"));
const examples = [
  ...samples.map((x) => x[1]),
  "export const Badge: React.FC = () => <b>{useScore()}</b>;",
  "export function Score(){const [s,set]=useState(2);return <button data-1p-ignore='true' onClick={()=>set(s+1)}>=That's {s}</button>}",
  "export class Row extends React.Component<Props,State>{render(){return <b>{this.props.label}</b>}}",
  String.raw`export const View = () => <input placeholder="\\textit &amp; \n"/>;`,
  "export function load(data){ const {item:{id}={}}=data;do{next(id)}while(more()); }",
  "'use client'; import {useScore} from 'data'; export const Score=memo(()=>{const n=useScore();return <b>{n}</b>});",
  "export const Wrap = memo(forwardRef(({x},ref)=>{const [n]=useState(1);return <a ref={ref}>{x+n}</a>}));",
  "const _track=3; export function useTotal(){return useService().useTotal()}",
  "export default memo(function Box(){const id=useId();return <div id={id}/>});",
];
const ignore = new Set([
  "loc",
  "start",
  "end",
  "extra",
  "comments",
  "leadingComments",
  "innerComments",
  "trailingComments",
  "errors",
]);
function structure(code) {
  return JSON.parse(
    JSON.stringify(parse(code, tsx).program, (k, v) =>
      ignore.has(k) ? undefined : v,
    ),
  );
}
const config = {
  configFile: false,
  babelrc: false,
  filename: "sample.tsx",
  sourceMaps: true,
  parserOpts: tsx,
};
async function check() {
  for (const text of examples) {
    const opts = { ...config, plugins: [[refresh, { skipEnvCheck: true }]] };
    const expected = await ref.transformAsync(text, opts),
      actual = await core.transformAsync(text, opts);
    assert.deepEqual(structure(actual.code), structure(expected.code), text);
    assert.deepEqual(actual.map.sources, expected.map.sources);
    assert.deepEqual(actual.map.sourcesContent, [text]);
  }
  const edit = () => ({
    visitor: {
      Identifier(p) {
        if (p.node.name === "base") p.node.name = "total";
      },
    },
  });
  const source = "export const score =\n    base + 1;";
  const result = core.transformSync(source, { ...config, plugins: [edit] });
  const position = originalPositionFor(new TraceMap(result.map), {
    line: 1,
    column: result.code.indexOf("total"),
  });
  assert.equal(position.line, 2);
  assert.equal(position.column, 4);
  const fromTree = core.transformFromAstSync(
    core.parseSync(source, config),
    source,
    { ...config, plugins: [edit] },
  );
  assert.equal(fromTree.code, result.code);
  const plugins = [FEATURES.fields, FEATURES.privateMethods].map(
    (feature) => (api) =>
      createClassFeaturePlugin({ api, feature, name: "feature" + feature }),
  );
  for (const source of [
    "class Score {total=7;read(){return this.total}}",
    "class Score {#n=6;read(){return ++this.#n}}",
    "class Score {#add(x){return x+3} read(){return this.#add(4)}}",
    "const Object=7;class Score {total=Object;read(){return this.total}}",
  ]) {
    const { code } = core.transformSync(source, { ...config, plugins });
    assert.equal(core.traverse.hasType(parse(code), "PrivateName"), false);
    assert.equal(Function(code + ";return new Score().read()")(), 7);
  }
  console.log(
    examples.length +
      " VPM Fast Refresh modules checked against Core " +
      ref.version +
      ", source positions and 4 class executions passed",
  );
}
function registerProbe() {
  // Resolve the unchanged hook's peer locally. No app manifest or workspace
  // node_modules contents are changed.
  const temp = fs.realpathSync(
    fs.mkdtempSync(path.join(require("node:os").tmpdir(), "core-hook-")),
  );
  try {
    const mods = path.join(temp, "node_modules");
    fs.mkdirSync(path.join(mods, "@babel"), { recursive: true });
    fs.symlinkSync(
      folder("vbabel-core"),
      path.join(mods, "@babel/core"),
      "dir",
    );
    const worker = folder("vbabel-register");
    const dest = path.join(mods, "vbabel-register");
    fs.mkdirSync(dest);
    for (const file of ["index.cjs", "cache.cjs", "package.json"])
      fs.copyFileSync(path.join(worker, file), path.join(dest, file));
    for (const dep of Object.keys(
      require(worker + "/package.json").dependencies,
    ))
      fs.symlinkSync(folder(dep), path.join(mods, dep), "dir");
    const register = require(dest);
    try {
      const file = path.join(temp, "migration.cjs");
      fs.writeFileSync(file, "module.exports = 3;");
      const edit = () => ({
        visitor: {
          NumericLiteral(p) {
            p.node.value += 4;
          },
        },
      });
      register({
        cwd: temp,
        configFile: false,
        babelrc: false,
        cache: false,
        extensions: [".cjs"],
        plugins: [edit],
      });
      assert.equal(require(file), 7);
      console.log("Isolated CommonJS worker hook passed");
    } finally {
      register.revert();
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
check()
  .then(registerProbe)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
