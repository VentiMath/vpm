import { sync, type Platform } from "vcapacitor-cli";
const ios: Platform = "ios";
sync(ios).then((result) => result.assets);
