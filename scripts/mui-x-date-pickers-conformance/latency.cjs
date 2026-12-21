"use strict";
const run = require("./chrome.cjs");
const { writeFileSync } = require("node:fs");
const assert = require("node:assert/strict");
async function sample(page, note) {
  return page.evaluate(async (isNote) => {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    const samples = [];
    for (let i = -2; i < 8; i++) {
      window.show({ note: isNote, pair: !isNote });
      await frame();
      const opener = document.querySelector("#root button");
      await frame();
      const started = performance.now();
      opener.click();
      let frames = 0;
      for (;;) {
        await frame();
        if (++frames > 180) throw Error("No usable calendar grid");
        const days = Array.from(
          document.querySelectorAll('button[role="gridcell"]'),
        );
        if (days.length < 28) continue;
        const day = isNote ? days.at(-1) : days[19];
        const box = day.getBoundingClientRect();
        if (
          !day.disabled &&
          box.width &&
          box.height &&
          day.contains(
            document.elementFromPoint(
              box.x + box.width / 2,
              box.y + box.height / 2,
            ),
          )
        )
          break;
      }
      if (i >= 0)
        samples.push({ frames, ms: +(performance.now() - started).toFixed(2) });
    }
    return samples;
  }, note);
}
run(async (open) => {
  const report = { pairs: [] };
  for (let n = 0; n < 4; n++) {
    const pair = {};
    for (const line of n % 2 ? ["vpm", "app"] : ["app", "vpm"]) {
      const page = await open(line, "production", false, false);
      report.chrome = page.context().browser().version();
      pair[line] = {};
      for (const kind of ["event", "reminder"])
        pair[line][kind] = await sample(page, kind === "reminder");
      assert.deepEqual(page.errors, []);
      await page.close();
    }
    report.pairs.push(pair);
  }
  for (const kind of ["event", "reminder"]) {
    for (const line of ["app", "vpm"]) {
      const times = report.pairs
        .flatMap((pair) => pair[line][kind].map((item) => item.ms))
        .sort((a, b) => a - b);
      console.log(kind, line, "median ms", (times[15] + times[16]) / 2);
    }
  }
  if (process.env.OUTPUT)
    writeFileSync(process.env.OUTPUT, JSON.stringify(report, null, 2) + "\n");
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
