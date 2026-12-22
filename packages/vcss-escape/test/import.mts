import escape from "vcss-escape";
import pure from "vcss-escape/pure";
const id: string = escape("A B") + pure("-4");
// @ts-expect-error an argument is required
pure();
