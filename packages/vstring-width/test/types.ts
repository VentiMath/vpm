import width = require('../index.cjs');
const options: width.Options = {ambiguousIsNarrow: false, countAnsiEscapeCodes: true};
const value: number = width('字', options);
void value;
// @ts-expect-error strings only in the public declaration
width(42);
