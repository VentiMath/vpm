import width = require("vcli-width");
const opts: width.Options = {
  output: { columns: 60 },
  tty: { getWindowSize: () => [20, 80] },
};
const size: number = width(opts) || width();
void size;
width({
  output: {
    // @ts-expect-error invalid size query
    getWindowSize() {
      return 42;
    },
  },
});
