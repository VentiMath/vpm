import api = require("vhas-flag");
const enable: boolean = api("color=256", ["--color=256"] as const);
api("-c");
