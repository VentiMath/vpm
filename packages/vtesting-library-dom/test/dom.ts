import dom = require("vtesting-library-dom");
const result: HTMLInputElement | null =
  dom.screen.queryByRole<HTMLInputElement>("textbox", { name: /score/ });
const all: HTMLElement[] = dom.within(document.body).getAllByText("draft");
const pending: Promise<HTMLElement> = dom.findByRole(
  document.body,
  "heading",
  { level: 2 },
  { timeout: 100 },
);
const event: Event = dom.createEvent.click(document.body);
dom.fireEvent(document.body, event);
dom.fireEvent.change(document.body, { target: { value: "testing" } });
// @ts-expect-error queries can return null
const button: HTMLButtonElement =
  dom.screen.queryByRole<HTMLButtonElement>("button");
// @ts-expect-error no unknown methods
dom.fireEvent.notAnEvent(document.body);
