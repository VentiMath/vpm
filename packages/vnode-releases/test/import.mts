import { releases, schedule } from "vnode-releases";
import data from "vnode-releases/data/processed/envs.json" with { type: "json" };
import dates from "vnode-releases/data/release-schedule/release-schedule.json" with { type: "json" };
const version: string = data[0].version;
const history: typeof releases = data;
const windows: typeof schedule = dates;
const end: string | undefined = schedule.v26?.end;
