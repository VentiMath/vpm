import {
  screen,
  waitFor,
  getByRole,
  configure,
  within,
  getQueriesForElement,
  type BoundFunction,
  queries,
} from "vtesting-library-dom";
configure((config) => ({ asyncUtilTimeout: config.asyncUtilTimeout + 100 }));
const tabs: Promise<HTMLElement[]> = screen.findAllByRole("tab", {
  selected: true,
});
const btn: HTMLButtonElement = getByRole<HTMLButtonElement>(
  document.body,
  "button",
);
const custom = getQueriesForElement(document.body, {
  titleOf(root: HTMLElement, n: number) {
    return root.title.slice(n);
  },
});
const text: string = custom.titleOf(2);
const get: BoundFunction<typeof queries.getByLabelText> =
  within(btn).getByLabelText;
const specific: HTMLInputElement = get<HTMLInputElement>("score");
const answer: Promise<number> = waitFor(async () => 42);
// @ts-expect-error level is numeric
screen.getByRole("heading", { level: "one" });
