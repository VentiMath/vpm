import api = require("vset-cookie-parser");
const list: string[] = api.splitCookiesString("a=1, b=2");
