import api = require("voutvariant");
function check(x: unknown) {
  api.invariant(typeof x === "string", "bad %s", x);
  x.toLowerCase();
  api.invariant.as(TypeError, x.length, "empty");
}
