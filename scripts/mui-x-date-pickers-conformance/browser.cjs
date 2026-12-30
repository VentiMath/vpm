"use strict";
const assert = require("node:assert/strict");
const mode = process.env.VPM_REACT_MODE || "production";
const now = "2028-02-14T21:12:45.345Z";
const initial = "2028-02-20T12:40";
const day = (page, n) =>
  page
    .locator("button[role=gridcell]")
    .filter({ hasText: new RegExp("^" + n + "$") });
const action = (page, text) =>
  page.getByRole("button", { name: text, exact: true });
const values = (page) => page.evaluate(() => window.events);
async function show(page, options = {}, end = false) {
  await page.evaluate((opts) => window.show(opts), options);
  await page
    .locator("#root button")
    .nth(end ? 1 : 0)
    .click();
  await page.waitForSelector("button[role=gridcell]");
}
async function closed(page) {
  await page.waitForSelector("[role=dialog]", { state: "detached" });
  return values(page);
}
async function trace(page, mobile) {
  const out = {};
  const reminder = async (name, date, button) => {
    await show(page, { note: true, mobile, initial: date });
    assert.ok(await day(page, 13).isDisabled());
    assert.ok(await day(page, 14).isEnabled());
    if (typeof button === "number") await day(page, button).click();
    else await action(page, button).click();
    out[name] = await closed(page);
  };
  await reminder("future", null, 20);
  assert.deepEqual(out.future, [["change", "2028-02-20T08:00:00.000Z"]]);
  await reminder("reschedule", initial, 23);
  await reminder("clear", initial, "Clear");
  await reminder("empty", null, "Clear");
  await reminder("today", null, "Today");
  assert.deepEqual(out.today, [
    ["change", now],
    ["accept", now],
    ["close", null],
  ]);
  await show(page, { mobile, pair: true }, true);
  out.end = [
    await day(page, 13).isDisabled(),
    await day(page, 14).isEnabled(),
    await day(page, 29).isEnabled(),
  ];
  assert.deepEqual(out.end, [true, true, true]);
  await page.keyboard.press("Escape");
  await closed(page);
  for (const key of ["cancel", "accept", "escape"]) {
    await show(page, { mobile });
    assert.ok(await day(page, 25).isDisabled());
    assert.ok(await day(page, 24).isEnabled());
    await day(page, 20).click();
    if (key === "cancel") await action(page, "Cancel").click();
    if (key === "escape") await page.keyboard.press("Escape");
    if (key === "accept") {
      if (mobile) await action(page, "Next").click();
      else {
        const pick = async (name, label) =>
          page
            .getByRole("listbox", { name })
            .locator("[role=option]")
            .filter({ hasText: label })
            .first()
            .click();
        await pick("Select hours", /^02$/);
        await pick("Select minutes", /^45$/);
        await pick("Select meridiem", /^AM$/);
      }
      await action(page, "OK").click();
    }
    out[key] = await closed(page);
  }
  assert.equal(out.cancel[1][1], "2028-02-14T21:35:17.123Z");
  assert.equal(
    out.accept.at(-2)[1],
    mobile ? "2028-02-20T21:35:17.123Z" : "2028-02-20T10:45:17.123Z",
  );
  assert.deepEqual(page.errors, []);
  return out;
}
async function local(page, mobile) {
  await show(page, { mobile, note: true });
  await day(page, 14).click();
  assert.deepEqual(await closed(page), [["change", now]]);
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    "Set Reminder",
  );
  if (mobile) {
    await page.evaluate(() => window.show({ mobile: true, dark: true }));
    await page.locator("#root input").first().click();
    await page.waitForSelector("button[role=gridcell]");
    await day(page, 20).click();
    await action(page, "Next").click();
    await page
      .getByRole("listbox", { name: "Select minutes" })
      .locator("button")
      .filter({ hasText: "10" })
      .click();
    await action(page, "OK").click();
    assert.equal((await closed(page)).at(-2)[1], "2028-02-20T21:10:17.123Z");
  } else {
    await show(page);
    await day(page, 14).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.equal((await values(page))[0][1], "2028-02-15T21:35:17.123Z");
    await page.keyboard.press("Escape");
    await closed(page);
    await show(page);
    await action(page, "Previous month").click();
    await action(page, "Switch to year view").click();
    await page.getByRole("option", { name: "2027", exact: true }).click();
    await day(page, 31).click();
    await action(page, "OK").click();
    assert.equal((await closed(page))[0][1], "2027-01-31T21:35:17.123Z");
    await page.evaluate(() => window.show({}));
    const input = page.locator("#root input").first();
    await input.fill("02/31/2028 01:10 PM");
    await input.press("Enter");
    assert.equal(await input.getAttribute("aria-invalid"), "true");
    const invalid = ["change", null, "invalidDate"];
    assert.deepEqual(await values(page), [invalid]);
    await input.blur();
    assert.deepEqual(
      await values(page),
      [invalid],
      "Enter then blur reports once",
    );
    await input.fill("02/22/2028 12:05 AM");
    await input.press("Enter");
    assert.deepEqual(await values(page), [
      invalid,
      ["change", "2028-02-22T08:05:17.123Z"],
    ]);

    // The calendar serializes the change into its form before saving.
    // A partially cleared field must invalidate the old value on blur.
    await page.evaluate(() => window.show({}));
    const partial = (await input.inputValue()).slice(2);
    await input.fill(partial);
    await input.blur();
    assert.deepEqual(await values(page), [invalid]);
    assert.equal(await input.inputValue(), partial);
    assert.equal(await input.getAttribute("aria-invalid"), "true");
    await input.fill("01" + partial);
    await input.blur();
    assert.equal(await input.getAttribute("aria-invalid"), "false");
    assert.deepEqual(await values(page), [
      invalid,
      ["change", "2028-01-14T21:35:17.123Z"],
    ]);

    await input.fill("02/25/2028 02:00 PM");
    await input.blur();
    assert.deepEqual((await values(page)).at(-1), ["change", null, "maxDate"]);
    await input.fill("");
    await input.blur();
    assert.deepEqual((await values(page)).at(-1), ["change", null]);
    assert.equal(await input.getAttribute("aria-invalid"), "false");

    await page.evaluate(() => window.show({}));
    const saved = await input.inputValue();
    await input.fill(partial);
    await input.press("Escape");
    assert.equal(await input.inputValue(), saved);
    assert.deepEqual(await values(page), []);
    await input.fill("");
    await input.blur();
    assert.deepEqual(await values(page), [["change", null]]);

    // Exercise the actual delete/repair path, including the controlled
    // null echo and preservation of the same focused section.
    await page.evaluate(() =>
      window.show({
        initial: "2028-01-31T12:20:17.123",
        options: { maxDate: null },
      }),
    );
    const month = page.getByRole("spinbutton", { name: "Month" });
    await month.click();
    await page.keyboard.press("Delete");
    assert.deepEqual(await values(page), [invalid]);
    assert.equal(await month.innerText(), "MM");
    assert.equal(await month.getAttribute("aria-invalid"), "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    assert.ok(await month.evaluate((el) => el === document.activeElement));
    await page.keyboard.press("End");
    assert.equal(await input.inputValue(), "12/31/2028 12:20 PM");
    assert.deepEqual(await values(page), [
      invalid,
      ["change", "2028-12-31T20:20:17.123Z"],
    ]);
    await month.press("Home");
    await month.press("ArrowUp");
    assert.equal(await input.inputValue(), "02/29/2028 12:20 PM");
    await month.press("ArrowRight");
    assert.equal(
      await page.evaluate(() =>
        document.activeElement.getAttribute("aria-label"),
      ),
      "Day",
    );
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    assert.equal(await input.inputValue(), "02/28/2029 12:20 PM");
    await month.press("0");
    await page.keyboard.press("3");
    await page.keyboard.press("Enter");
    assert.equal(await input.inputValue(), "03/28/2029 12:20 PM");
    assert.deepEqual((await values(page)).at(-1), [
      "change",
      "2029-03-28T19:20:17.123Z",
    ]);
  }
  assert.deepEqual(page.errors, []);
}
require("./chrome.cjs")(async (open) => {
  for (const mobile of [false, true]) {
    const control = await open("app", mode, mobile);
    const reference = await trace(control, mobile);
    await control.close();
    for (const line of ["current", "vpm"]) {
      const page = await open(line, mode, mobile);
      try {
        assert.deepEqual(await trace(page, mobile), reference);
        if (line === "vpm") await local(page, mobile);
      } catch (e) {
        console.error({ mobile, line, errors: page.errors.slice(0, 2) });
        throw e;
      }
      await page.close();
    }
    console.log(
      mode,
      mobile ? "dialog" : "desktop",
      Object.keys(reference).length,
      "flows matched on 8.7.0, 9.20.0 and VPM. Additional VPM checks passed.",
    );
  }
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
