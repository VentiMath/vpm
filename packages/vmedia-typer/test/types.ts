import media from 'vmedia-typer/legacy';
import { parse, format, test, type MediaType, type FormatInput } from 'vmedia-typer/legacy';
const parsed: MediaType = parse('application/problem+json');
parsed.subtype = 'vnd.example';
const input: FormatInput = { type: 'text', subtype: 'plain', suffix: null } as const;
const value: string = format(input);
const valid: boolean = test(media.format(parsed));
// @ts-expect-error no automatic coercion
test(1);
// @ts-expect-error both name components are required
format({ type: 'text' });
// @ts-expect-error suffix is a string, null or omitted
format({ type: 'text', subtype: 'plain', suffix: 1 });
void [value, valid];

import {parse as currentParse, format as currentFormat} from 'vmedia-typer';
const current: string = currentFormat(currentParse('text/html'));
// @ts-expect-error current API does not accept null suffix
currentFormat({type:'text',subtype:'html',suffix:null});
void current;
