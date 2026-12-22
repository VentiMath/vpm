import "vtesting-library-jest-dom";
import * as assertions from "vtesting-library-jest-dom/matchers";
declare const view: jest.Matchers<void, unknown>;
view.toHaveAttribute("href", "");
view.toHaveClass(/tag/, "blue");
const msg: string = assertions.toHaveTextContent(null, /score/).message();
// @ts-expect-error no numeric attribute names
view.toHaveAttribute(7);
