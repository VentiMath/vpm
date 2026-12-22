import all = require("vtesting-library-jest-dom/matchers");
import type { DOMAssertions } from "vtesting-library-jest-dom";
declare const view: DOMAssertions<void>;
view.toHaveAttribute("href", "/apps/contests");
view.toHaveFormValues({ name: "person" });
const check: boolean = all.toHaveAttribute(null, "href").pass;
// @ts-expect-error attribute name is required
view.toHaveAttribute();
