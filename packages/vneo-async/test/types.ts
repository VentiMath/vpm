import async = require("vneo-async");
async.each(
  ["a.ts", "b.ts"],
  (file, next) => {
    file.toUpperCase();
    next(null, true);
  },
  (error) => {
    if (error) throw error;
  },
);
async.forEach({ a: 1 }, (value, next) => {
  value.toFixed(2);
  next();
});
// @ts-expect-error continuation flag is boolean
async.each([1], (value, next) => next(null, "stop"));
