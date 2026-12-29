"use strict";
const assert = require("node:assert/strict");
const examples = {
  "entry.js":
    'import {x as y} from "dep"; export const f = () => y?.name ?? "empty"; export {y}',
  "ui.tsx":
    'type Props = {title: string}; export function Label({title}: Props) {return <><b data-id="1">{title}</b><Icon /></>}',
  "types.ts":
    'interface Styles<T> { readonly x?: T; render(s:string):number } type Keys<T> = {[P in keyof T]?: T[P]}; const labels = ["x"] satisfies string[];',
  "store.ts":
    "class Rows extends Map<string, number> { override set(key: string, row: number) { return super.set(key, row) } }",
  "async.mjs":
    "export async function load(name) { try { return (await import(name)).default } catch (err) { throw err } }",
  "plugin.ts":
    'export default {resolveId(id: string){if(id.startsWith("virtual:"))return id},transform(code:string){return {code,map:null}}}',
};
module.exports = function trees(load) {
  const { parseSync } = load("rolldown/utils");
  let ts = 'import type {Program} from "@oxc-project/types"\n';
  for (const [filename, code] of Object.entries(examples)) {
    const { program, errors } = parseSync(filename, code);
    assert.deepEqual(errors, []);
    ts += "(" + JSON.stringify(program) + " satisfies Program);\n";
  }
  return (
    ts +
    `
    import type {ArrowFunctionExpression, MemberExpression, Node} from "@oxc-project/types"
    declare const arrow: ArrowFunctionExpression, member: MemberExpression, node: Node
    if(!arrow.expression) arrow.body.body.map(s => s.type)
    if(!member.computed) member.property.name.toLowerCase()
    if(node.type === 'JSXElement') node.openingElement.attributes.map(a => a.type)
    // @ts-expect-error No catch-all for malformed syntax nodes.
    const malformed: Node = {type: "Identifier",name: 17,start:0,end:1}
  `
  );
};
