"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const panel = `import {Avatar} from '@astryxdesign/core/Avatar';
import {Table} from '@astryxdesign/core/Table';
import {TextInput} from '@astryxdesign/core/TextInput';
export function Panel({rows, style}) {
  return <>
    <Avatar size="small" />
    <Table rows={rows} tableProps={{'aria-label': 'Results', className: 'scores'}} />
    <TextInput className="search" style={style} />
  </>;
}
`;
const selector =
  ".astryx-radio .astryx-radio-dot, .astryx-checkbox { color: currentColor }\n";
const source = `import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';
export const ventiTheme=defineTheme({
  name: "venti", extends: neutralTheme,
  typography:{scale:{base:13,ratio:1.2}},
  tokens:{"--spacing-2":"6px","--font-family-body":"Geist, sans-serif"}
});
`;
function fixture() {
  const cwd = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vastryx-project-")),
  );
  const file = (name) => path.join(cwd, name);
  const read = (name) => fs.readFileSync(file(name), "utf8");
  function write(name, value) {
    fs.mkdirSync(path.dirname(file(name)), { recursive: true });
    fs.writeFileSync(file(name), value);
  }
  function reset() {
    fs.rmSync(file("out"), { recursive: true, force: true });
    write("src/Panel.tsx", panel);
    write("src/app.css", selector);
    write("demo.ts", source);
  }
  function cleanup() {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
  try {
    fs.symlinkSync(
      path.join(__dirname, "node_modules"),
      file("node_modules"),
      "dir",
    );
    write(
      "package.json",
      JSON.stringify({
        name: "astryx-fixture",
        private: true,
        type: "module",
        dependencies: require("./package.json").dependencies,
      }),
    );
    reset();
  } catch (e) {
    cleanup();
    throw e;
  }
  return { cwd, file, read, write, reset, cleanup };
}
function css(text) {
  const start = text.indexOf("@layer reset,");
  if (start < 0) throw Error("Missing CSS layers");
  return text.slice(start);
}
// Compare the attributes and expressions of this fixed panel independently
// of the printer's quote choices, return parentheses and JSX whitespace.
function panelOutput(text) {
  return text.match(/<(?:Table|Avatar|TextInput)\b[^>]*\/>/g)?.map((tag) =>
    tag
      .replace(
        /=\{(['"])([\w -]+)\1\}|=(['"])([\w -]+)\3/g,
        (_, a, b, c, d) => '="' + (b || d) + '"',
      )
      .replace(/\s+/g, " ")
      .replace(/\s*\/>/, "/>"),
  );
}
function measureOutput(project, record) {
  const { type, data } = record;
  switch (type) {
    case "upgrade.run":
      return {
        type,
        count: data.filesChanged,
        panel: panelOutput(project.read("src/Panel.tsx")),
        css: project.read("src/app.css"),
      };
    case "template.copy":
      return { type, source: project.read("out/page.tsx") };
    case "theme.build":
      return {
        type,
        tokens: data.tokenCount,
        components: data.componentCount,
        css: css(project.read("out/theme.css")),
      };
    default:
      return { type, data };
  }
}
const commands = [
  ["upgrade", "--from", "0.1.2", "--apply"],
  ["template", "table", "out"],
  ["theme", "build", "demo.ts", "--out", "out/theme.css"],
];
module.exports = { fixture, commands, measureOutput };
