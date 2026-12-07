import etag = require('vetag/legacy');
import defaultImport from 'vetag/legacy';
import { statSync } from 'node:fs';
const results: string[] = [etag('text'), defaultImport(Buffer.from('bytes')), etag(new Uint8Array(1)),
  etag(statSync('.')), etag(statSync('.', { bigint: true })), etag({ size: 1n, mtime: new Date() }, { weak: false })];
void results;
// @ts-expect-error unsupported entity
etag(1);

import {etag as current, type FileStats} from 'vetag';
const tags: string[] = [current(new DataView(new ArrayBuffer(8))), current(new Uint16Array(2)), current(statSync('.'))];
const stats: FileStats = statSync('.');
void [tags,stats];
// @ts-expect-error Raw ArrayBuffer is not a view.
current(new ArrayBuffer(3));
