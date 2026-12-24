"use strict";
require("../../../scripts/check-bun.cjs");
const a = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/react-refresh-conformance/";
const { site, candidate, transform, observe } = require(
  path.join(root, fixture, "transform.cjs"),
);
const upstream = "react-refresh",
  vpm = "vreact-refresh";
const workloads = [
  [
    "Stateless TSX",
    "export function Badge({label}:{label:string}){return <span>{label}</span>}",
  ],
  [
    "State and custom hooks",
    "import {useItems} from './items';export function Search(){const [query,setQuery]=useState('');const items=useItems(query);const count=useMemo(()=>items.length,[items]);return <input value={query} onChange={e=>setQuery(e.target.value)} aria-label={String(count)}/>}",
  ],
  [
    "Forwarded input",
    "export const Field=memo(forwardRef(function Field(props,ref){const id=useId();return <input id={id} ref={ref} {...props}/>;}));",
  ],
  [
    "Twelve components",
    Array.from(
      { length: 12 },
      (_, i) =>
        "export function Row" +
        i +
        "({item}){const [on,toggle]=useReducer(v=>!v,false);return <button onClick={toggle}>{on && item.name}</button>}",
    ).join("\n"),
  ],
];
const options = { skipEnvCheck: true };
const cases = workloads.map(([name, source]) => {
  const expected = observe(transform(site, source, options).ast);
  a.ok(expected.families.length);
  return {
    name,
    make(line) {
      const plugin = line === upstream ? site : candidate;
      return () => transform(plugin, source, options, true);
    },
    validate(result) {
      a.ok(result.code.includes("$RefreshReg$"));
      a.deepEqual(observe(result.ast), expected);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "hooks.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "transform.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
