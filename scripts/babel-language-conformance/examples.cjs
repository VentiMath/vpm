"use strict";
const path = require("node:path");
const { createRequire } = require("node:module");
function folder(name) {
  const dir = process.env.VPM_LEAF_INSTALL;
  return dir
    ? path.dirname(
        createRequire(path.resolve(dir, "package.json")).resolve(
          name + "/package.json",
        ),
      )
    : path.resolve(__dirname, "../../packages", name);
}
const js = { sourceType: "module" };
const tsx = { ...js, plugins: ["typescript", "jsx"] };
const commands = Array.from(
  { length: 8 },
  (_, i) =>
    "export async function read" +
    i +
    "(api, id, update) { const base = 'records" +
    i +
    "/'; const url = base + id; return api(null, update ? 'PATCH' : 'GET', url, { id }); }",
).join("\n");
const writes = Array.from(
  { length: 8 },
  (_, i) =>
    "export function save" +
    i +
    "(store: Store, id: string, record: Row) { const target = store.collection('entries').doc(id); const data = { ...record, seq: " +
    i +
    " } satisfies Row; return target.set(data); }",
).join("\n");
const component =
  "export const List = ({rows, select}) => <section>{rows.map(row => <button type=\"button\" key={row.id} onClick={() => select(row.id)}>{row.title ?? 'Untitled'}</button>)}</section>;";
const samples = [
  ["CLI handlers", commands, js],
  ["Typed document writes", writes, tsx],
  ["JSX with nested callbacks", component, tsx],
];
module.exports = { folder, js, tsx, samples };
