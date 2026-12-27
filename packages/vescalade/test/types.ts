import find = require("vescalade");
import sync = require("vescalade/sync");
const match: sync.Callback = (folder, names) =>
  names.includes("package.json") ? folder : undefined;
const direct: string | undefined = sync(".", match);
const pending: Promise<string | undefined> = find(".", match);
void direct;
void pending;
// @ts-expect-error callback must supply a path or decline
find(".", () => true);
