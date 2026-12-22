import api = require("vto-regex-range");
const pattern: string = api("001", "031", { capture: true, strictZeros: true });
api.clearCache();
