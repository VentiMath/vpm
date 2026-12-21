"use strict";
const assert = require("node:assert/strict");
const { build } = require("./build.cjs");
const mode = process.env.VPM_REACT_MODE || "production";
process.env.NODE_ENV = mode;
const ids = Array.from({ length: 12 }, (_, i) => i);

async function grid(page, n, items = ids, sequential = false) {
  await page.waitForFunction(
    ({ n, items, sequential }) => {
      const cards = Array.from(document.querySelectorAll("article"));
      if (!window.grid || cards.length !== items.length) return false;
      const sums = Array(n).fill(0);
      return (
        cards.every((el, i) => {
          const slot = sequential ? i % n : sums.indexOf(Math.min(...sums));
          sums[slot] += el.offsetHeight + 16;
          return (
            +el.dataset.id === items[i] && Number(el.style.order) === slot + 1
          );
        }) && window.grid.offsetHeight === Math.max(...sums) + 16
      );
    },
    { n, items, sequential },
    { timeout: 4500 },
  );
  return page.evaluate(() => {
    const origin = window.grid.getBoundingClientRect();
    return [
      origin.height,
      ...Array.from(document.querySelectorAll("article"), (el) => {
        const box = el.getBoundingClientRect();
        return [
          +el.dataset.id,
          +el.style.order,
          Math.round(box.left - origin.left),
          Math.round(box.top - origin.top),
          Math.round(box.width),
        ];
      }),
    ];
  });
}
async function timeline(page, props) {
  return page.evaluate((opts) => {
    window.draw({ ...opts, view: "feed" });
    const nodes = [
      ...document.querySelectorAll(
        "ul,li,.MuiTimelineSeparator-root,.MuiTimelineConnector-root,.MuiTimelineDot-root,.MuiTimelineContent-root,.MuiTimelineOppositeContent-root",
      ),
    ];
    return nodes.map((el) => {
      const css = getComputedStyle(el);
      return [
        el.tagName,
        el.className.split(" ").filter((c) => !c.startsWith("css-")),
        css.display,
        css.flexDirection,
        css.flex,
        css.alignItems,
        css.margin,
        css.padding,
        css.color,
        css.backgroundColor,
        css.border,
        css.borderRadius,
        css.boxShadow,
        css.textAlign,
        css.minHeight,
        css.fontSize,
        el.offsetLeft,
        el.offsetTop,
        el.offsetHeight,
        el.offsetWidth,
        el.tagName === "LI" ? getComputedStyle(el, "::before").display : null,
      ];
    });
  }, props);
}
async function trace(page, line) {
  const result = {};
  const draw = (props) => page.evaluate((p) => window.draw(p), props);
  await draw({ view: "grid" });
  for (const [width, columns] of [
    [1100, 3],
    [599, 1],
    [600, 2],
    [959, 2],
    [960, 3],
    [1280, 4],
    [1920, 5],
    [2300, 5],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    result["width " + width] = await grid(page, columns);
  }
  await draw({ view: "grid", expanded: true });
  result.six = await grid(page, 6);
  await page.setViewportSize({ width: 1024, height: 900 });
  await grid(page, 3);
  // Keep an input focused while an earlier card is dismissed.
  await page.evaluate(() => {
    window.kept = document.querySelector('article[data-id="4"] button');
    window.kept.focus();
  });
  const rest = ids.filter((i) => i !== 1);
  await draw({ view: "grid", items: rest });
  result.dismiss = await grid(page, 3, rest);
  assert.ok(await page.evaluate(() => document.activeElement === window.kept));
  await page.evaluate(() => {
    document.querySelector("article").style.height = "220px";
  });
  result.growth = await grid(page, 3, rest);
  await draw({ view: "grid", items: [] });
  await page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  await draw({ view: "grid", items: ids, options: { sequential: true } });
  result.sequential = await grid(page, 3, ids, true);
  result.timeline = await timeline(page, {});
  assert.equal(result.timeline[1].at(-1), "none");
  assert.equal(
    result.timeline.filter((row) =>
      row[1].includes("MuiTimelineConnector-root"),
    ).length,
    2,
  );
  for (const position of ["right", "left", "alternate", "alternate-reverse"]) {
    result[position] = await timeline(page, {
      position,
      app: false,
      opposite: true,
    });
  }
  result.dark = await timeline(page, { dark: true });
  await page.evaluate(() => window.stopLab());
  assert.equal(await page.locator("#root > *").count(), 0);
  assert.deepEqual(page.labErrors, [], line + " errors");
  return result;
}

async function notes(open) {
  const input = {
    view: "grid",
    options: { defaultColumns: 2, defaultHeight: 640, defaultSpacing: 2 },
  };
  const html = require(build("vpm", false, mode)).render(input);
  const page = await open("vpm", mode, html);
  await page.evaluate((props) => {
    window.first = document.querySelector("article");
    window.draw(props);
  }, input);
  const before = await grid(page, 3);
  assert.equal(
    await page.evaluate(
      () => window.first === document.querySelector("article"),
    ),
    true,
  );
  // A real image expands after hydration, while Motion still translates and scales its card.
  await page.evaluate(async () => {
    const el = window.first;
    el.style.height = "auto";
    el.style.transform = "translateY(20px) scale(.5)";
    const photo = new Image();
    photo.style.display = "block";
    el.append(photo);
    photo.src =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="640"></svg>',
      );
    await photo.decode();
  });
  const after = await grid(page, 3);
  assert.ok(after[0] > before[0]);
  assert.ok(await page.evaluate(() => window.first.offsetHeight >= 640));
  await page.evaluate(() => window.draw({ view: "grid", items: [] }));
  await page.waitForFunction(
    () => window.grid.offsetHeight === 0 && !window.grid.children.length,
    null,
    { timeout: 3000 },
  );
  assert.equal(await page.evaluate(() => window.first.style.order), "");
  await page.evaluate(() => window.stopLab());
  assert.deepEqual(page.labErrors, [], "hydration and delayed image");
  await page.close();
}

require("./chrome.cjs")(async (open) => {
  await notes(open);
  const candidate = await open("vpm", mode);
  const results = await trace(candidate, "vpm");
  await candidate.close();
  for (const name of ["app", "current"]) {
    const page = await open(name, mode);
    const reference = await trace(page, name);
    for (const key of Object.keys(results))
      assert.deepEqual(results[key], reference[key], name + " " + key);
    await page.close();
  }
  console.log(
    Object.keys(results).length * 2,
    "matching Chrome layout and timeline checks in",
    mode,
  );
}).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
