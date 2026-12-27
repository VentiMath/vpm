import create = require("vy18n");
const m: create.Messages = create();
m.updateLocale({ Item: { one: "item", other: "items" } });
const current: string = m.locale;
void current;
// @ts-expect-error the count must be a number
m.__n("one", "many", "three");
