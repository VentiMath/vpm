import engine = require("vasamuzakjp-nwsapi");
declare const document: { documentElement: { id: string } | null };
const api = engine({ document });
api.configure({ LOGERRORS: false });
const result: string | undefined = api.first(".target")?.id;
// @ts-expect-error requires an element
api.match(".x", 123);
