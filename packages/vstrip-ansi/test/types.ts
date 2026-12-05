import stripAnsi = require('../index.cjs');
const output: string = stripAnsi('\u001b[31mhello\u001b[m');
// @ts-expect-error strings only
stripAnsi(123);
void output;

const pieces: Array<[string, boolean]> = stripAnsi.segments('x');
void pieces;
