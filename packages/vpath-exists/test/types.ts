import api = require("vpath-exists");
const present: boolean = api.sync("package.json");
const asyncPresent: Promise<boolean> = api(".");
