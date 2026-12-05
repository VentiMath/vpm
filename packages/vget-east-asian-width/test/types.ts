import {eastAsianWidth, eastAsianWidthType, type WidthType, type Options} from '../index.cjs';
const options: Options = {ambiguousAsWide: true};
const width: 1 | 2 = eastAsianWidth(0x4e00, options);
const type: WidthType = eastAsianWidthType(0x4e00);
void [width, type];
// @ts-expect-error code points are numbers
 eastAsianWidth('字');
// @ts-expect-error unknown option
 eastAsianWidth(65, {wide: true});
