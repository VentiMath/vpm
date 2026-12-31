"use strict";

// Runs inside Chrome on the mounted editor, including the extension specs
// that Tiptap collects into records without an Object prototype.
module.exports = function schemaOrder() {
  const { schema } = window.editor;
  const { nodes, marks } = schema.spec;
  function sequence(specs, compiled) {
    const names = [];
    specs.forEach((name, spec) => {
      if (compiled[name].spec !== spec || specs.get(name) !== spec)
        throw Error("Detached spec for " + name);
      names.push(name);
    });
    if (names.length !== specs.size) throw Error("Missing schema entry");
    return names;
  }
  const nodeOrder = sequence(nodes, schema.nodes);
  const markOrder = sequence(marks, schema.marks);
  const name = schema.topNodeType.contentMatch.defaultType.name;
  const text = schema.text("Proof", [
    schema.mark("italic"), schema.mark("bold"),
  ]);
  const original = schema.node("doc", null, schema.node("paragraph", null, text));
  const copy = schema.nodeFromJSON(original.toJSON());
  copy.check();
  if (!copy.eq(original)) throw Error("Mark round trip changed the document");
  return { nodeOrder, markOrder, defaultType: name, htmlMarks: copy.firstChild.firstChild.marks.map(m => m.type.name) };
};
