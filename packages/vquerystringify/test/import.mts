import * as api from "vquerystringify";
const x: string = api.stringify(api.parse("?q=x+y"), true);
