import D = require("vdecimal-js");
const one: D = D.mul(2n, "0.5");
const ok: boolean = one.minus(0.5).modulo("0.1").isZero();
// @ts-expect-error rounding modes stop at 8
one.toNearest(1, 9);
