import register, { revert, type Options } from "vbabel-register";
const options: Options = {
  sourceMaps: "both",
  cache: false,
  only: [(file) => Boolean(file?.endsWith(".ts"))],
};
register(options);
revert();
