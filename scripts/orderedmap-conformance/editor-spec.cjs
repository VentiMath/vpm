"use strict";
// Schema shape for SimpleEditor. Keep the registration order of both maps.
// Parsing, node views and DOM rendering are covered in the editor fixture.
module.exports = function editorSpec() {
  const block = { group: "block", content: "inline*" };
  const list = { group: "block list", content: "listItem+" };
  const item = { content: "paragraph block*" };
  const nodes = Object.assign(Object.create(null), {
    paragraph: block,
    bulletList: list,
    doc: { content: "block+" },
    hardBreak: { inline: true, group: "inline" },
    heading: { ...block, attrs: { level: { default: 1 } } },
    horizontalRule: { group: "block" },
    listItem: item,
    orderedList: { ...list, attrs: { start: { default: 1 } } },
    text: { group: "inline" },
    blockquote: { group: "block", content: "block+" },
    codeBlock: { group: "block", content: "text*", marks: "", code: true },
    taskList: { group: "block list", content: "taskItem+" },
    taskItem: { ...item, attrs: { checked: { default: false } } },
    image: { group: "block", attrs: { src: {} } },
    imageUpload: { group: "block", atom: true },
  });
  const marks = Object.assign(Object.create(null), {
    link: { attrs: { href: {} } },
    bold: {},
    code: { excludes: "_" },
    italic: {},
    strike: {},
    underline: {},
    highlight: { attrs: { color: { default: null } } },
    superscript: {},
    subscript: {},
  });
  return { nodes, marks };
};
