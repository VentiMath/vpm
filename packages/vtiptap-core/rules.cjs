"use strict";
const { session } = require("./commands.cjs");
class InputRule {
  constructor(options) {
    Object.assign(this, options);
  }
}
const make = (kind) => (options) => new InputRule({ ...options, kind });
const markInputRule = make("mark"),
  markPasteRule = make("mark"),
  wrappingInputRule = make("wrap"),
  textblockTypeInputRule = make("block"),
  nodeInputRule = make("node"),
  textInputRule = make("text");
function results(find, text, all) {
  if (typeof find === "function") {
    const result = find(text);
    return result
      ? [].concat(result).map((m) => Object.assign([m.text], m))
      : [];
  }
  find.lastIndex = 0;
  return all && find.global
    ? Array.from(text.matchAll(find))
    : [find.exec(text)].filter(Boolean);
}
function span(m) {
  const part = m.replaceWith ?? m.at(-1);
  const full = m.length > 2 ? m[1] : m[0];
  return {
    start: m.index + m[0].indexOf(full),
    length: full.length,
    body: part,
  };
}
function attributes(rule, m) {
  return typeof rule.getAttributes === "function"
    ? rule.getAttributes(m)
    : rule.getAttributes;
}
function input(editor, pm, rules, from, to, text) {
  const { doc } = editor.state,
    $pos = doc.resolve(from);
  if ($pos.parent.type.spec.code || $pos.marks().some((m) => m.type.spec.code))
    return false;
  const before =
    $pos.parent.textBetween(
      Math.max(0, $pos.parentOffset - 500),
      $pos.parentOffset,
      null,
      "\ufffc",
    ) + text;
  for (const rule of rules) {
    const m = results(rule.find, before, false)[0];
    if (!m || m.index + m[0].length !== before.length) continue;
    const start = from + text.length - m[0].length;
    const op = session(editor, pm),
      { tr, commands } = op.props;
    const attrs = attributes(rule, m);
    if (attrs === false) continue;
    switch (rule.kind) {
      case "text": {
        const find = m[1] ?? m[0],
          i = m[0].lastIndexOf(find);
        tr.insertText(
          rule.replace + m[0].slice(i + find.length),
          start + i,
          to,
        );
        break;
      }
      case "mark": {
        const { start: i, body } = span(m);
        if (!body || !$pos.parent.type.allowsMarkType(rule.type)) continue;
        const pos = from + text.length - before.length + i;
        tr.insertText(body, pos, to)
          .addMark(pos, pos + body.length, rule.type.create(attrs))
          .removeStoredMark(rule.type);
        break;
      }
      case "node":
        if (
          !commands.insertContentAt(
            { from: start + (m[0].length - m[0].trimStart().length), to },
            rule.type.create(attrs),
          )
        )
          continue;
        break;
      case "wrap": {
        tr.delete(start, to);
        if (!commands.wrapIn(rule.type, attrs)) continue;
        const boundary = start - 1,
          prev = tr.doc.resolve(boundary).nodeBefore;
        if (
          prev?.type === rule.type &&
          (!rule.joinPredicate || rule.joinPredicate(m, prev)) &&
          pm.transform.canJoin(tr.doc, boundary)
        )
          tr.join(boundary);
        break;
      }
      case "block":
        tr.delete(start, to);
        if (!commands.setNode(rule.type, attrs)) continue;
        break;
      default:
        if (
          rule.handler({
            ...op.props,
            range: { from: start, to },
            match: m,
          }) === null
        )
          continue;
    }
    if (!tr.docChanged) continue;
    op.finish();
    editor.lastRule = { before: doc, from, to, text, after: editor.state.doc };
    return true;
  }
  return false;
}
function pasted(pm, rules, slice) {
  const { Fragment, Slice } = pm.model;
  function walk(fragment) {
    const nodes = [];
    fragment.forEach((n) => {
      if (!n.isText) {
        nodes.push(n.isLeaf || n.type.spec.code ? n : n.copy(walk(n.content)));
        return;
      }
      if (n.marks.some((m) => m.type.spec.code)) {
        nodes.push(n);
        return;
      }
      const candidates = [];
      for (const rule of rules)
        for (const m of results(rule.find, n.text, true)) {
          const attrs = attributes(rule, m);
          if (attrs !== false)
            candidates.push({ ...span(m), mark: rule.type.create(attrs) });
        }
      if (!candidates.length) {
        nodes.push(n);
        return;
      }
      let cursor = 0;
      for (const { start, length, body, mark } of candidates.sort(
        (a, b) => a.start - b.start,
      )) {
        if (start < cursor || !body) continue;
        if (start > cursor) nodes.push(n.cut(cursor, start));
        nodes.push(n.withText(body).mark(mark.addToSet(n.marks)));
        cursor = start + length;
      }
      if (cursor < n.text.length) nodes.push(n.cut(cursor));
    });
    return Fragment.fromArray(nodes);
  }
  return new Slice(walk(slice.content), slice.openStart, slice.openEnd);
}
module.exports = {
  input,
  pasted,
  InputRule,
  markInputRule,
  markPasteRule,
  wrappingInputRule,
  textblockTypeInputRule,
  nodeInputRule,
  textInputRule,
};
