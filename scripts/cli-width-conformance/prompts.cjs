"use strict";
const assert = require("node:assert/strict"),
  { stripVTControlCharacters: plain } = require("node:util");
const { fixture, questions, ask, terminal } = require("./questions.cjs");
const reference = require("@clack/prompts"),
  candidate = fixture("vclack-prompts");

// Compare visible rows, not the number of cursor commands used to draw them.
// All interactive samples here fit the terminal and use one-cell glyphs.
function screen(chunks) {
  const rows = [];
  let y = 0,
    x = 0;
  const data = chunks.join("");
  for (const token of data.match(/\x1b\[[?0-9;]*[a-zA-Z]|[\s\S]/gu)) {
    if (token.startsWith("\x1b")) {
      const n = Number(token.slice(2, -1)) || 1;
      switch (token.at(-1)) {
        case "A":
          y = Math.max(0, y - n);
          break;
        case "B":
          y += n;
          break;
        case "D":
          x = Math.max(0, x - n);
          break;
        case "G":
          x = n - 1;
          break;
        case "J":
          rows.length = y + 1;
          rows[y] = (rows[y] ?? "").slice(0, x);
          break;
        case "K":
          rows[y] = "";
          break;
        case "m":
        case "h":
        case "l":
          break;
        default:
          throw Error(JSON.stringify(token));
      }
    } else if (token === "\n") {
      y++;
      x = 0;
    } else if (token === "\r") x = 0;
    else {
      const row = rows[y] ?? "";
      rows[y] = row.slice(0, x) + token + row.slice(x + 1);
      x++;
    }
  }
  return rows.join("\n").trimEnd();
}
function transcript(api, columns) {
  const t = terminal(columns);
  api.intro("Project setup", t);
  api.note(
    "Write design tokens to src/theme. Choose a directory.\n  你好 🌊",
    "Next steps",
    t,
  );
  api.note("Ready", "Template", t);
  for (const k of ["info", "step", "warn", "warning", "success", "error"])
    api.log[k]("File\n  nested", t);
  const s = api.spinner(t);
  s.start("Installing");
  s.stop("Installed");
  api.outro("Complete", t);
  api.cancel("Aborted", t);
  t.input.destroy();
  t.output.end();
  return plain(t.chunks.join(""));
}
(async () => {
  for (const q of questions) {
    const a = await ask(reference, false, q),
      b = await ask(candidate, false, q);
    const first = ({ chunks }) => plain(chunks.join("")).split("\n└")[0];
    assert.equal(first(b), first(a));
    assert.equal(
      screen(b.chunks),
      screen(a.chunks),
      JSON.stringify(q) +
        " " +
        JSON.stringify([screen(a.chunks), screen(b.chunks)]),
    );
  }
  for (const columns of [22, 26, 40, 64, 80, 120])
    assert.equal(
      transcript(candidate, columns),
      transcript(reference, columns),
    );
  console.log(
    questions.length +
      " answers and initial/final screens, plus 6 setup transcripts matched",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
