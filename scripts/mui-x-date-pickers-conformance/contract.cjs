"use strict";
const assert = require("node:assert/strict");
const { build } = require("./build.cjs");
const controls = ["app", "current", "vpm"].map((line) => [
  line,
  require(build(line)),
]);
const cases = [
  [{ pair: true }, ["02/14/2028 01:35 PM", "02/24/2028 05:10 PM"]],
  [{ initial: "2028-02-29T00:05:00" }, ["02/29/2028 12:05 AM"]],
  [{ mobile: true, initial: "2028-02-01T12:10:00" }, ["02/01/2028 12:10 PM"]],
  [{ note: true, initial: "2028-02-19T23:59:59" }, ["02/19/2028 11:59 PM"]],
  [{ note: true }, []],
  [
    {
      initial: null,
      options: {
        label: undefined,
        slotProps: {
          textField: {
            id: "birthday",
            label: "Birthday",
            helperText: "Required",
            error: true,
            fullWidth: true,
          },
        },
      },
    },
    [],
  ],
];
for (const [line, { render }] of controls) {
  for (const [props, values] of cases) {
    const html = render(props);
    for (const expected of values)
      assert.ok(html.includes(expected), line + " missing " + expected);
    if (!values.length)
      assert.doesNotMatch(html, /\d\d\/\d\d\/\d{4} \d\d:\d\d [AP]M/);
    assert.doesNotMatch(html, /Invalid Date|role="gridcell"/);
    if (props.note) assert.match(html, /Set Reminder/);
    if (props.options) {
      assert.match(html, /Birthday/);
      assert.match(html, /Required/);
    }
  }
}
console.log(
  "18 server checks for event pairs, reminders, leap day, AM/PM, blank and error states passed.",
);
