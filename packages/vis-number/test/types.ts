import api = require("vis-number");
function inspect(x: unknown) {
  if (api(x)) {
    const value: number | string = x;
    return Number(value);
  }
}
