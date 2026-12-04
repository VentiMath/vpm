import which = require('../index.cjs');
const one: string = which.sync('tool');
const many: string[] = which.sync('tool', {all: true});
const maybe: Promise<string | null> = which('tool', {nothrow: true});
const maybeMany: Promise<string[] | null> = which('tool', {all: true, nothrow: true});
which('tool', (error, result) => { if (error) throw error; void result; });
// @ts-expect-error paths are strings
which.sync('tool', {path: [1]});
void [one, many, maybe, maybeMany];
