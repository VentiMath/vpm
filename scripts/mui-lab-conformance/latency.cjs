"use strict";
const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const run = require("./chrome.cjs");

// Measure frames to correct order and height, including the observer and React.
// These are wall-clock samples from one browser, not standalone CPU timings.
async function sample(page) {
  return page.evaluate(async () => {
    const next = () => new Promise((done) => requestAnimationFrame(done));
    window.draw({
      view: "grid",
      items: Array.from({ length: 48 }, (_, i) => i),
    });
    const cards = Array.from(document.querySelectorAll("article"));
    if (cards.length !== 48) throw Error("Missing cards");
    const sizes = cards.map((node) => node.offsetHeight + 16);
    const samples = [];
    for (let round = -2; round < 10; round++) {
      const height = round % 2 === 0 ? 530 : 110;
      sizes[0] = height + 16;
      const columns = [0, 0, 0];
      const orders = sizes.map((size) => {
        const slot = columns.indexOf(Math.min(...columns));
        columns[slot] += size;
        return String(slot + 1);
      });
      const expected = Math.max(...columns) + 16;
      await next();
      const start = performance.now();
      cards[0].style.height = height + "px";
      let frames = 0;
      do {
        await next();
        if (++frames > 120) throw Error("Grid did not settle");
      } while (
        window.grid.offsetHeight !== expected ||
        !cards.every((node, i) => node.style.order === orders[i])
      );
      if (round >= 0)
        samples.push({
          height,
          frames,
          ms: +(performance.now() - start).toFixed(2),
        });
    }
    window.stopLab();
    return samples;
  });
}
run(async (open) => {
  const results = { pairs: [] };
  for (let i = 0; i < 4; i++) {
    const pair = {};
    for (const line of i % 2 ? ["vpm", "app"] : ["app", "vpm"]) {
      const page = await open(line);
      results.chrome = page.context().browser().version();
      pair[line] = await sample(page);
      assert.deepEqual(page.labErrors, []);
      await page.close();
    }
    results.pairs.push(pair);
  }
  for (const line of ["app", "vpm"]) {
    const samples = results.pairs.flatMap((pair) => pair[line]);
    const frames = samples.map((s) => s.frames).sort((a, b) => a - b);
    const times = samples.map((s) => s.ms).sort((a, b) => a - b);
    console.log(
      line,
      "median frames",
      (frames[19] + frames[20]) / 2,
      "median ms",
      (times[19] + times[20]) / 2,
    );
  }
  if (process.env.OUTPUT)
    writeFileSync(process.env.OUTPUT, JSON.stringify(results, null, 2) + "\n");
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
