import api = require("visobject");
function keys(x: unknown) {
  return api(x) ? Object.keys(x) : [];
}
