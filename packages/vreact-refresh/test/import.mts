import plugin, { type Options } from "vreact-refresh/babel";
const settings: Options = {
  refreshReg: "reg",
  refreshSig: "sig",
  emitFullSignatures: true,
};
const name: string = plugin(
  { env: () => "development", types: {} },
  settings,
).name;
// @ts-expect-error boolean option
const bad: Options = { skipEnvCheck: "true" };
