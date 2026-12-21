import { styleq, type StyleResult } from "vstyleq";
const base = { $$css: true, p: "x", q: null } as const;
const merge = styleq.factory({ transform: (rule) => rule, disableMix: true });
const result: StyleResult = merge([base, false, [{ "--a": 4 }]], null);
const classes: string = result[0];
void classes;
// @ts-expect-error a style argument is not an arbitrary string
styleq("color");
