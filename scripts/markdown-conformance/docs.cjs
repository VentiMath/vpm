"use strict";
function setup(marked, prism) {
  // Model the reader contract using synthetic anchors and a synchronous queue.
  marked.Lexer.prototype.lex = function (source) {
    this.blockTokens(
      source.replace(/\r\n?|\u2424/g, "\n").replace(/\t/g, "    "),
      this.tokens,
    );
    for (const work of this.inlineQueue)
      this.inlineTokens(work.src, work.tokens);
    this.inlineQueue.length = 0;
    return this.tokens;
  };
  const renderer = new marked.Renderer();
  renderer.heading = (html, depth) => {
    const label = html
      .replace(/<\/?code>/g, "")
      .toLowerCase()
      .replace(/\W+/g, "-");
    const link =
      depth <= 3 ? '<a id="' + label + '" href="#' + label + '"></a>' : "";
    return "<h" + depth + ">" + link + html + "</h" + depth + ">";
  };
  return marked.setOptions({
    renderer,
    gfm: true,
    breaks: false,
    sanitize: false,
    pedantic: false,
    smartypants: false,
    highlight(text, language) {
      const grammar =
        { ts: "typescript", tsx: "typescript", css: "css", diff: "diff" }[
          language
        ] ?? "tsx";
      return prism.highlight(text, prism.languages[grammar], language);
    },
  });
}
function originalPrism() {
  const p = require("prismjs");
  for (const name of [
    "css",
    "diff",
    "javascript",
    "jsx",
    "markup",
    "typescript",
  ])
    require("prismjs/components/prism-" + name);
  return p;
}
const guide =
  "# Event settings\n\nChoose **Save** or [review the guide][guide].\n\n- Select a date\n- Add a note with `code`\n- Check _reminders_\n\n[guide]: /docs/settings";
const grid =
  "## Field reference\n\n| Name | State | Count |\n| :--- | :---: | ---: |\n" +
  Array.from(
    { length: 12 },
    (_, i) => "| `field" + i + "` | **ready** | " + i + " |",
  ).join("\n");
const example =
  "### Typed example\n\n```ts\nconst title: string = 'Ready';\nif (title.length > 0) console.log(title);\n```";
function cases() {
  const trials = [
    guide,
    grid,
    example,
    "text **bold *italic***",
    "***bold** italic*",
    "***bold*italic**",
    "x<y && y>z",
    "</span>",
    "text\n2. example",
    "- **x**\n  1. abc\n  2. xyz",
    "![x](<./hello world.png>)",
    "### title #",
    "[not](http://test.com/wow%2Fabc)",
    "<b>Hel**lo**</b>",
    "a\n   b",
    '[abc](<foo bar> "Title")',
    "~~~ts\n~~~",
    "\\<hi\\>",
    "a &amp; b",
    "| Name |\n| --- |\n| foo |",
    "a\n---\nfoo",
    "foo\n\n <code>test</code>",
    "",
    "a\r\nb\rc\u2424d\n\n\tsample",
    "### `item` => label\n\n#### Inner",
    "> first\n> second\n>\n> **third**",
    "---\n\nword\n====\n\nnext\n----",
    "- one\n- two\n  - child\n  - second",
    "1. first\n\n2. next",
    "3. three\n4. four",
    "- [x] done\n- [ ] pending",
    "| a | b |\n| --- | --- |\n| x\\|y | **ok** |",
    "<div>\n<strong>Hello</strong>\n</div>\n\nText",
    "[See][id]\n\n[id]: /guide 'View'",
    "[One][]\n\n[one]: /path",
    "![](/assets/profile.png)",
    '[value](a(b).html "label")',
    "foo_bar_name",
    "A  \nb",
    "---\n\n___\n\n* * *",
    "<https://example.org>",
    "https://example.com/a(b) and www.example.com.",
    "A & B < 3 > 2 &amp; 'yes'",
    "\\*literal\\*",
    "`<tag>&amp;`",
    "`` x`y ``",
    "~~~css\n.x { color: red; }\n~~~",
    "```diff\n- old\n+ new\n```",
    "```tsx\nconst n: number = 4;\n```",
    "~~~ts demo\nlet n = 1;\n~~~",
    "<span>inline</span> and <kbd>enter</kbd>",
    "    const value = 42;",
    "```\n<Example />\n```",
  ];
  for (const part of [
    "Plain text",
    "em _word_",
    "**bold** and *italic*",
    "~~old~~",
    "`x & y`",
    "[documentation](/index)",
    "![alt](/photo.png)",
    "one **and _two_**",
    "*a **b** c*",
    "***all***",
    "<span>abc</span>",
    "A & B",
    "[xref][ref]",
  ]) {
    for (const prefix of [
      "",
      "# ",
      "## ",
      "### ",
      "#### ",
      "##### ",
      "###### ",
      "> ",
      "- ",
      "1. ",
    ])
      trials.push(prefix + part + "\n\n[ref]: /ref");
  }
  return trials;
}
module.exports = { setup, originalPrism, cases, guide, grid, example };
