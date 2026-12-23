import test = require("vtesting-library-react");
import type { ReactNode } from "react";
const rows = (view: ReturnType<typeof test.render>) =>
  view.getAllByTestId("item").map((el) => el.textContent);
const view = test.render(null, {
  wrapper: ({ children }: { children: ReactNode }) => children,
});
rows(view);
const input: HTMLInputElement = view.getByRole<HTMLInputElement>("textbox");
test.fireEvent.change(input, { target: { value: "a" } });
const hook = test.renderHook((id: number) => String(id), { initialProps: 1 });
const result: string = hook.result.current;
hook.rerender(2);
// @ts-expect-error input must remain a number
hook.rerender("x");
// @ts-expect-error React 19 cannot use legacy roots
test.render(null, { legacyRoot: true });
