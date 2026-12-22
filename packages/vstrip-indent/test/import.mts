import strip, { dedent } from "vstrip-indent";
const result: string = dedent(strip(" a"));
// @ts-expect-error requires one string
dedent();
