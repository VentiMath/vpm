"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, extension) {
  const core = load("@tiptap/core"),
    kit = load("@tiptap/starter-kit").default.configure({ codeBlock: false });
  const rows = [extension.options];
  for (const options of [
    {},
    {
      defaultLanguage: "js",
      languageClassPrefix: "lang-",
      HTMLAttributes: { class: "example" },
    },
  ]) {
    const subject = extension.configure(options);
    const schema = core.getSchema([kit, subject]),
      type = schema.nodes.codeBlock;
    const context = { type, options: subject.options, name: type.name };
    const { content, code, defining, marks, group, parseDOM, toDOM } =
      type.spec;
    rows.push(
      content,
      code,
      defining,
      marks,
      group,
      parseDOM[0].tag,
      parseDOM[0].preserveWhitespace,
    );
    const { language } = subject.config.addAttributes.call(context);
    for (const classList of [
      [],
      ["language-css"],
      ["lang-py"],
      ["abc", "language-c++", "language-haskell"],
      ["language-"],
      ["lang-go", "language-js"],
    ])
      rows.push(language.parseHTML({ firstElementChild: { classList } }));
    for (const attrs of [
      undefined,
      { language: "js" },
      { language: null },
      { language: "c++" },
    ]) {
      const node = type.createChecked(attrs, schema.text(" \nπ < y && 🙂\n"));
      const reloaded = schema.nodeFromJSON(node.toJSON());
      reloaded.check();
      rows.push(reloaded.toJSON(), toDOM(reloaded));
      const cmds = subject.config.addCommands.call(context);
      const commands = {
        setNode: (...args) => args,
        toggleNode: (...args) => args,
      };
      rows.push(
        cmds.setCodeBlock(attrs)({ commands }),
        cmds.toggleCodeBlock(attrs)({ commands }),
      );
    }
    for (const rule of subject.config.addInputRules.call(context)) {
      for (const prefix of ["", " ", "a"])
        for (const a of ["`", "~"])
          for (let size = 1; size <= 5; size++)
            for (const lang of ["", "js", "CSS", "py3", "a-b"])
              for (const last of ["", " ", "\n", "\t", "  "]) {
                const m = rule.find.exec(prefix + a.repeat(size) + lang + last);
                rows.push(m && [...m]);
              }
    }
  }
  return rows;
}
contract("code-block", "CodeBlock", probe, ["current"]).catch(fail);
