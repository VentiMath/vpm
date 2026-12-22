import D, { Decimal } from "vdecimal-js";
const value: Decimal = new D("0.15").toNearest("0.1", Decimal.ROUND_HALF_EVEN);
const result: number = D.add(value, 1).neg().toNumber();
// @ts-expect-error general precision settings are out of scope
D.config({ precision: 12 });
