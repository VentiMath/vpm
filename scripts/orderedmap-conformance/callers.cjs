'use strict';
const assert = require('node:assert/strict');
const upstream = require('orderedmap');
const replacement = process.env.VPM_ORDEREDMAP_ENTRY ? require(process.env.VPM_ORDEREDMAP_ENTRY) : require('../../packages/vorderedmap');
function run(Map) {
  let calls = 0;
  const tracked = new Proxy(Map, {get(target, key) { return key === 'from' ? value => { calls++; return target.from(value); } : Reflect.get(target, key); }});
  const {Schema} = require('./model.cjs')('prosemirror-model', tracked);
  const base = Map.from({doc: {content: 'block+'}, paragraph: {content: 'inline*', group: 'block'}, text: {group: 'inline'}});
  const nodes = base.addBefore('paragraph', 'heading', {content: 'inline*', group: 'block', attrs: {level: {default: 1}}}).append({image: {inline: true, group: 'inline', attrs: {src: {}}, atom: true}});
  const marks = Map.from({em: {}}).addToStart('strong', {}).append({link: {attrs: {href: {}}}});
  const schema = new Schema({nodes, marks});
  assert(schema.spec.nodes instanceof Map); assert(schema.spec.marks instanceof Map);
  assert.equal(schema.topNodeType.contentMatch.defaultType.name, 'heading');
  const doc = schema.node('doc', null, [schema.node('heading', {level: 2}, schema.text('Title')), schema.node('paragraph', null, [schema.text('Hello', [schema.mark('em'), schema.mark('strong')]), schema.node('image', {src: 'example.png'})])]);
  doc.check(); const json = doc.toJSON(); assert.deepEqual(schema.nodeFromJSON(json).toJSON(), json);
  assert.deepEqual(json.content[1].content[0].marks.map(mark => mark.type), ['strong', 'em']);
  const second = new Schema({nodes: nodes.remove('heading'), marks: marks.update('em', {excludes: 'strong'})});
  assert.equal(second.topNodeType.contentMatch.defaultType.name, 'paragraph');
  assert.equal(schema.nodes.heading.name, 'heading');
  assert.equal(base.get('heading'), undefined);
  const editor = new Schema(require('./editor-spec.cjs')());
  const example = editor.node('doc', null, [
    editor.node('heading', {level: 2}, editor.text('Proof')),
    editor.node('taskList', null, [
      editor.node('taskItem', {checked: true}, editor.node('paragraph', null, [
        editor.text('item', [editor.mark('italic'), editor.mark('bold')]),
        editor.node('hardBreak'),
      ])),
    ]),
    editor.node('imageUpload'),
  ]);
  example.check();
  assert.equal(editor.spec.nodes.size, 15);
  assert.equal(editor.spec.marks.size, 9);
  assert.equal(editor.topNodeType.contentMatch.defaultType.name, 'paragraph');
  assert.equal(editor.marks.link.rank, 0);
  assert.deepEqual(example.child(1).firstChild.firstChild.firstChild.marks.map(m => m.type.name), ['bold', 'italic']);
  assert(editor.nodeFromJSON(example.toJSON()).eq(example));
  assert.equal(calls, 6);
  return {json, example: example.toJSON(), nodes: Object.keys(editor.nodes), marks: Object.keys(editor.marks)};
}
assert.deepEqual(run(replacement), run(upstream));
console.log('Model 1.26.0 matches for schema edits, SimpleEditor order, marked task items and document round trips.');
