import api, { each, type Next } from "vneo-async";
each(new Set([1, 2]), (value, next) => {
  value.toFixed();
  next(null, false);
});
api.forEach(["a"], (file: string, index: number, next: Next) => {
  file.charAt(index);
  next();
});
