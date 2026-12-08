import vary, { append } from 'vvary/legacy';
import type { ServerResponse } from 'node:http';
declare const res: ServerResponse;
const result: string = append('Accept', Object.freeze(['Origin', 'Cookie']));
vary(res, 'Origin');
vary(res, ['Accept']);
vary({ getHeader: () => undefined, setHeader(_name, value) { const v: string = value; void v; } }, 'Accept');
// @ts-expect-error missing header methods
vary({}, 'Origin');
// @ts-expect-error fields must be strings
append('', [1]);
// @ts-expect-error header must be a string
append(1, 'Origin');
void result;

import { vary as currentVary, append as currentAppend, parse, format, type Response } from 'vvary';
const currentResponse: Response = res;
currentVary(currentResponse, 'Origin');
const formatted: string = format(parse(currentAppend('Accept', '')));
void formatted;
// @ts-expect-error format requires an array of strings
format('Origin');
