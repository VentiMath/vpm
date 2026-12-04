import isexe = require('../index.cjs');
const value: Promise<boolean> = isexe('tool', {uid: 10, groups: [20]});
const result: boolean = isexe.win32.sync('tool.EXE', {pathExt: '.EXE;.CMD'});
isexe('tool', (error, executable) => { if (error) throw error; const check: boolean | undefined = executable; void check; });
// @ts-expect-error groups are numeric
isexe('tool', {groups: ['staff']});
void [value, result];
