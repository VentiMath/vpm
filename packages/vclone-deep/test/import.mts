import copy from "vclone-deep";
const config = copy([["env", { targets: { node: true } }]] as const);
const flag: true = config[0][1].targets.node;
const dict = copy({ label: "hello" }, true);
// @ts-expect-error The policy must be boolean or callable.
copy(dict, "yes");
