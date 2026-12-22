import api from "visobject";
function keys(x: unknown) {
  return api(x) ? Object.keys(x) : [];
}
