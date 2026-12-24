"use strict";
const assert = require("node:assert/strict");
const {
  site,
  current,
  candidate,
  observe,
  transform,
} = require("./transform.cjs");
const scene = require("./vite.cjs");

const sources = [
  "export function Row(){return <input/>}",
  "export default function View(){const [n,add]=React.useState(2);return <b>{n}</b>}",
  'const Link = () => <a href="/"/>; export default Link',
  "const Form=memo(forwardRef((props,ref)=>{useEffect(()=>{});return null}))",
  "export default memo(()=>1)",
  "export default withTheme(Card)",
  "export const Panel=React.memo(function Body(){const v=useId();return <div>{v}</div>})",
  'const Route = lazy(()=>import("./page"));',
  "const Page=styled.div({}); const Test=()=> <Page/>;",
  "const Test=()=> React.createElement(Select); const Select=create();",
  "const useModel=()=>useState(3); export function Button(){const [v]=useModel();return <button>{v}</button>}",
  'import {useData} from "./db"; const Quiz=()=>useData()',
  'import * as lib from "./hooks"; function List(){return lib.useRows()}',
  "function View(){ return other.useExternal() }",
  "function Profile(){const [v,dispatch]=useReducer(reduce, initial, load);return v}",
  "function View(){const x=useContext(A); useEffect(effect,[]);return useMemo(()=>x,[x])}",
  "function View(){const state:Value=useState<number>(1);return state}",
  "function Header(){return useData(useId())}",
  "const Page=()=>{ const useValue=()=>useState(2);return useValue() }",
  "function Table(){const v=items.map(()=>useValue());return v}",
  "function Outer(){function Inner(){const y=useState(1);return y}return <Inner/>}",
  "const A=()=>()=>{}; class View extends React.Component{}",
  'const Icon=import("./data"); const Input=require("pkg");function Page(){return <><Input/><Icon/></>}',
  "const _track=1, _family=2; export const Menu=()=>useId();",
  "/* @refresh reset */ export function Hello(){ const a=useId();return a }",
  'const lower=()=>1;const Name="text"; export type Account={id:string}',
  "export default () => { const v=useValue(); return v }",
  "export function Kit(){useActionState();useOptimistic();useSyncExternalStore();useFormStatus();useTransition()}",
];
function protocol() {
  let count = 0;
  for (const source of sources)
    for (const opts of [
      {},
      { emitFullSignatures: true },
      { refreshReg: "mark", refreshSig: "shape", skipEnvCheck: true },
    ]) {
      const run = (plugin) =>
        observe(
          transform(plugin, source, opts).ast,
          opts.refreshReg,
          opts.refreshSig,
        );
      const result = run(candidate);
      for (const control of [site, current])
        assert.deepEqual(result, run(control), source);
      count++;
    }
  console.log(
    count,
    "Fast Refresh callback comparisons with both control versions",
  );
}

// Execute synthetic transforms so a broken capture or a duplicated wrapper
// cannot pass just by matching registration counts.
function execute(plugin) {
  const source = [
    "const _track=true, _family=4;",
    "const useLive=()=>useState(2);",
    "const View=memo(forwardRef((props,ref)=>{const [n]=useLive();return n+props.k+ref}));",
    "function Parent(){return View({k:1}, 2)}",
    "const value=Parent();",
  ].join("\n");
  const { code } = transform(
    plugin,
    source,
    { emitFullSignatures: true },
    true,
  );
  const result = { wrappers: [], regs: [], signatures: [], calls: 0 };
  const functions = [];
  const wrap = (name) => (fn) => {
    result.wrappers.push(name);
    const next = (...args) => fn(...args);
    functions.push(fn, next);
    return next;
  };
  const mark = (value, name) => {
    assert.equal(typeof value, "function");
    result.regs.push([name, functions.indexOf(value)]);
  };
  const sig =
    () =>
    (value, key, force = false, deps) => {
      if (!value) result.calls++;
      else result.signatures.push([key, force, deps?.().map((d) => d.name)]);
      return value;
    };
  const run = new Function(
    "memo",
    "forwardRef",
    "useState",
    "$RefreshReg$",
    "$RefreshSig$",
    code + "\nreturn value;",
  );
  result.value = run(wrap("memo"), wrap("forwardRef"), (n) => [n], mark, sig);
  assert.equal(result.value, 5);
  assert.equal(result.calls, 2);
  return result;
}

async function vite(replacement) {
  return scene(replacement, async ({ root, plugins }) => {
    const [babel, runtime] = plugins;
    const code = sources[1],
      file = root + "/Demo.tsx";
    const setup = (isProduction, hmr) =>
      babel.configResolved({
        root,
        isProduction,
        command: isProduction ? "build" : "serve",
        server: { hmr },
        plugins,
      });
    setup(false, true);
    const dev = await babel.transform(code, file, { ssr: false });
    assert.ok(dev.code.includes("$RefreshReg$("));
    assert.ok(dev.code.includes("$RefreshSig$("));
    assert.ok(dev.code.includes("validateRefreshBoundaryAndEnqueueUpdate"));
    assert.ok(dev.map.sources.length);
    assert.ok(runtime.load("/@react-refresh").includes("getRefreshReg"));
    assert.ok(
      !(await babel.transform(code, file, { ssr: true }))?.code.includes(
        "$RefreshReg$(",
      ),
    );
    setup(true, true);
    assert.ok(
      !(await babel.transform(code, file, {}))?.code.includes("$RefreshReg$("),
    );
    setup(false, false);
    assert.ok(
      !(await babel.transform(code, file, {}))?.code.includes("$RefreshReg$("),
    );
    return dev.code.match(/"[A-Za-z0-9+/]{27}="/g);
  });
}
async function main() {
  await import("vite");
  protocol();
  for (const control of [site, current])
    assert.deepEqual(execute(candidate), execute(control));
  const control = await vite(false);
  assert.ok(control?.length);
  assert.deepEqual(await vite(true), control);
  console.log(
    "Wrapper identities, live bindings and Vite React 4.4.1 development, SSR, production and disabled HMR passed",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
