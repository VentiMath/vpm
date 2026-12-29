import table = require("vnode-releases");
import list = require("vnode-releases/data/processed/envs.json");
import dates = require("vnode-releases/data/release-schedule/release-schedule.json");
const version: string = list[0].version;
const release: typeof table.releases = list;
const start: string | undefined = dates.v24?.start;
// @ts-expect-error The release dataset projects just the version.
list[0].v8;
