import {
  render,
  renderHook,
  screen,
  type RenderResult,
} from "vtesting-library-react";
import { act, cleanup } from "vtesting-library-react/pure";
const r: RenderResult = render(null);
const list: Promise<HTMLElement[]> = screen.findAllByRole("listitem");
const form = render(null, { container: document.createElement("form") });
const host: HTMLFormElement = form.container;
const { result } = renderHook(() => false);
const loaded: boolean = result.current;
act(() => r.rerender("fresh"));
cleanup();
