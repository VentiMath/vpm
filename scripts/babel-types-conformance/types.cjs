"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { folder, isolated } = require("./isolated.cjs");
const up = require("@babel/types"),
  root = folder("vbabel-types"),
  api = require(root);
const parser = require("@babel/parser");
const tsx = [
  "export function Button({label='Go'}:Props){return <button title={label}>{label}</button>}",
  "import type {User} from './user'; export const List=({users}: {users: User[]})=> <ul>{users.map(({id})=><Row key={id} />)}</ul>",
  "'use client'; /* start */ export const App=memo(forwardRef(({value}, ref)=>{const [count, set]=useState(0); return <><Label>{value??count}</Label></>}));",
  "const useMode=()=>useContext(Theme); export default function View(){const v=useMode();useEffect(()=>log(v),[v]);return null}",
  "export const Panel=()=>{const onClick=()=>setOpen(x=>!x);return <Box css={{ color: 'red' }} {...rest} onClick={onClick}> Hello\n  world &amp; co\n </Box>}",
  "export const Card=()=>{const [id]=React.useState('id');if(!id)return null;function Info(){return <i/>}return <Info/>}",
  "export default class Row extends React.Component<Props>{#id=0;render(){return <strong>{this.#id}</strong>}}",
  "class Lookup<T>{ constructor(readonly data:T){} get<U extends keyof T>(k:U){return this.data[k]} }",
  "interface Props<T>{value:T} export const View=<T,>({value}:Props<T>)=> <span>{String(value)}</span>",
  "export { default as List } from './List';export * from './tools';",
  "const [a,,...args]=arr; const {a:key,...rest}=obj;function run({bar:b=key}){try{return obj?.[b]??a}catch(error){throw error}}",
  "import * as ui from './ui'; export const Demo=()=> <ui.Row value={obj.value} data-id='42'/>;",
  "const result: (number|string)[]=items.map((x,idx)=>x+idx); for(let i=0;i<5;i++)result[i] ||= 'N/A';",
  "const data={x, [field]: v, count: 0}; const {count} = data; class A{method(a){return a} [index](v){return v}}",
  "let a=0,b=1;({a,b}=record);for(const item of items) if(item) b+=item; export {a,b}",
  "export const x=tag`value \\n ${a}`; export const f=(x?:number)=>x satisfies number|undefined;",
];
const options = {
  sourceType: "module",
  plugins: ["jsx", "typescript", "importAttributes"],
};
function grammar() {
  assert.equal(
    fs.readFileSync(root + "/schema.json", "utf8"),
    require("./schema.cjs")(),
  );
  for (const k of [
    "BUILDER_KEYS",
    "VISITOR_KEYS",
    "TYPES",
    "ALIAS_KEYS",
    "FLIPPED_ALIAS_KEYS",
    "DEPRECATED_KEYS",
    "PLACEHOLDERS_ALIAS",
  ])
    assert.deepEqual(api[k], up[k], k);
  let checks = 0;
  for (const name of Object.keys(up.BUILDER_KEYS)) {
    for (const category of up.TYPES) {
      assert.equal(
        api.isType(name, category),
        up.isType(name, category),
        name + " " + category,
      );
      checks++;
    }
  }
  return checks;
}
function visit(source) {
  const tree = parser.parse(source, options),
    order = [];
  const parents = [];
  up.traverse(tree, {
    enter(node) {
      order.push(node.type);
      const p = parents.at(-1),
        g = parents.at(-2);
      const key = node.type + " in " + p?.type;
      for (const fn of [
        "isScope",
        "isBlockScoped",
        "isLet",
        "isVar",
        "isSpecifierDefault",
      ])
        assert.equal(!!api[fn](node, p), !!up[fn](node, p), fn + " " + key);
      if (p && (up.isIdentifier(node) || up.isJSXIdentifier(node)))
        for (const fn of ["isReferenced", "isBinding"])
          assert.equal(
            !!api[fn](node, p, g),
            !!up[fn](node, p, g),
            fn + " " + key + " " + node.name,
          );
      for (const fn of [
        "getBindingIdentifiers",
        "getOuterBindingIdentifiers",
        "getAssignmentIdentifiers",
      ]) {
        assert.deepStrictEqual(api[fn](node), up[fn](node), fn + " " + key);
      }
      if (up.isJSXElement(node))
        assert.deepEqual(
          api.react.buildChildren(node),
          up.react.buildChildren(node),
        );
      const args = up.BUILDER_KEYS[node.type].map((k) => node[k]);
      assert.deepStrictEqual(
        api[node.type](...args),
        up[node.type](...args),
        key,
      );
      parents.push(node);
    },
    exit() {
      parents.pop();
    },
  });
  const actual = [];
  api.traverseFast(tree, (n) => {
    actual.push(n.type);
  });
  assert.deepEqual(actual, order);
  for (const deep of [true, false])
    for (const omit of [true, false])
      assert.deepStrictEqual(
        api.cloneNode(tree, deep, omit),
        up.cloneNode(tree, deep, omit),
      );
  return order.length;
}
function general() {
  for (const value of [
    true,
    null,
    1,
    undefined,
    NaN,
    -0,
    Infinity,
    -42n,
    /hi/gi,
    ["test", 0],
    { hello: "there", ["__proto__"]: 42, default: 1 },
  ])
    assert.deepEqual(api.valueToNode(value), up.valueToNode(value));
  for (const name of [
    "x",
    "__proto__",
    "école",
    "α-β",
    "Ü-2",
    "class",
    "default",
    "await",
    "eval",
    "arguments",
    "3-name",
    "let",
    "this",
    "hello-world",
    "foo/bar",
    "$",
    "hello😀test",
    "123",
    "new",
    "",
  ]) {
    for (const fn of [
      "isValidIdentifier",
      "toIdentifier",
      "toBindingIdentifierName",
    ])
      assert.equal(api[fn](name), up[fn](name), fn + " " + name);
  }
  for (const [fn, args] of [
    ["identifier", [false]],
    ["stringLiteral", [9]],
    ["returnStatement", [1]],
    ["memberExpression", [up.identifier("a"), up.stringLiteral("x")]],
    ["templateLiteral", [[], []]],
    ["variableDeclaration", ["bad", []]],
    ["program", [[up.identifier("x")]]],
    ["assignmentExpression", ["=", up.numericLiteral(0), up.identifier("x")]],
  ]) {
    assert.throws(() => up[fn](...args), TypeError, fn);
    assert.throws(() => api[fn](...args), TypeError, fn);
  }
}
function transform(req) {
  const b = req("@babel/core"),
    refresh = req("react-refresh/babel");
  assert.equal(b.types, req("@babel/types"));
  const base = {
    configFile: false,
    babelrc: false,
    envName: "development",
    filename: "test.tsx",
    parserOpts: options,
    sourceMaps: true,
  };
  const results = [];
  for (const source of tsx)
    for (const plugin of [
      refresh,
      require("../../packages/vreact-refresh/index.cjs"),
    ]) {
      const { code, map } = b.transformSync(source, {
        ...base,
        plugins: [plugin],
      });
      results.push({ code, map });
    }
  for (const source of [
    "const a:number=1;export default a",
    "import type {X} from 'x';export const render=(x:X)=><span>{x.label}</span>",
    "export const active = item as const;",
    "class A{declare value:string; method(x:number){return x!}}",
    "class A{constructor(public v:string){}}",
  ]) {
    results.push(
      b.transformSync(source, {
        ...base,
        presets: [
          [
            require("../../packages/vbabel-preset-typescript").default,
            { allowDeclareFields: true },
          ],
        ],
      }).code,
    );
  }
  for (const invalid of ["enum Mode{open, closed} export const x=Mode.open;"])
    assert.throws(
      () =>
        b.transformSync(invalid, {
          ...base,
          presets: [require("../../packages/vbabel-preset-typescript").default],
        }),
      /Unsupported TypeScript runtime construct/,
    );
  const template = req("@babel/template").default;
  const result = template.statement("const %%ID%% = %%VAL%%;")({
    ID: b.types.identifier("title"),
    VAL: b.types.stringLiteral("Hello"),
  });
  results.push(
    b.transformFromAstSync(b.types.program([result]), "", base).code,
  );
  return results;
}
async function vite(req, tmp) {
  const controls = path.resolve(
    __dirname,
    "../react-refresh-conformance/node_modules",
  );
  const plugin = path.join(tmp, "plugin");
  fs.cpSync(path.join(controls, "@vitejs/plugin-react"), plugin, {
    recursive: true,
    filter: (f) => path.basename(f) !== "node_modules",
  });
  const { default: react } = await import(
    require("node:url").pathToFileURL(path.join(plugin, "dist/index.mjs")).href
  );
  const fromPlugin = require("node:module").createRequire(
    path.join(plugin, "dist/index.mjs"),
  );
  assert.equal(fromPlugin("@babel/core").types, req("@babel/types"));
  const plugins = react({ jsxImportSource: "@emotion/react" }),
    babel = plugins[0],
    out = [];
  for (const [isProduction, hmr, ssr] of [
    [false, true, false],
    [false, true, true],
    [false, false, false],
    [true, false, false],
  ]) {
    babel.configResolved({
      root: tmp,
      isProduction,
      command: isProduction ? "build" : "serve",
      server: { hmr },
      plugins,
    });
    const result = await babel.transform(tsx[2], tmp + "/Demo.tsx", { ssr });
    const text = (result?.code ?? "").replaceAll(tmp, "<root>");
    assert.equal(text.includes("$RefreshReg$("), hmr && !ssr && !isProduction);
    out.push(text);
  }
  return out;
}
async function main() {
  const pairs = grammar();
  const host = path.resolve(__dirname, "../react-refresh-conformance");
  const control = await isolated({}, vite, host);
  assert.deepEqual(
    await isolated({ types: "vbabel-types" }, vite, host),
    control,
  );
  general();
  const count = tsx.reduce((sum, s) => sum + visit(s), 0);
  const swap = { types: "vbabel-types" };
  const ref = transform(require),
    actual = isolated(swap, transform);
  assert.deepEqual(actual, ref);

  console.log(
    pairs,
    "type pairs,",
    count,
    "builder and binding checks,",
    actual.length,
    "Babel transforms and four Vite modes matched",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
