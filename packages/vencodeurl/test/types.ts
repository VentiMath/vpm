import encodeUrl = require('../legacy');
import encodeUrlDefault from '../legacy';

const url: string = encodeUrl('/path with spaces');
const missing: string = encodeUrl();
const opaque: unknown = { toString: () => '/custom path' };
const converted: string = encodeUrl(opaque);
const primitive: string = encodeUrl(Symbol('name'));
const imported: string = encodeUrlDefault('/path');
void [url, missing, converted, primitive, imported];

// @ts-expect-error Encoded URLs are strings.
const numeric: number = encodeUrl('/path');
// @ts-expect-error The API has one input and no options argument.
encodeUrl('/path', { decode: true });
void numeric;

import {encodeUrl as current} from '..';
const named: string = current('/path');
// @ts-expect-error Current API requires a string.
current();
// @ts-expect-error Current API does not coerce arbitrary input.
current({toString: () => '/path'});
void named;
