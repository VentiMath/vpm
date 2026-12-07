import fresh = require('vfresh/legacy');
import defaultImport from 'vfresh/legacy';
import { createServer } from 'node:http';
createServer((req, res) => { const result: boolean = fresh(req.headers, res.getHeaders()); void result; });
const result: boolean = defaultImport({ 'if-none-match': ['"a"', '"b"'] }, { etag: '"a"' });
void result;
// @ts-expect-error header values cannot be objects
fresh({ etag: {} }, {});

import {fresh as current, preconditionFailed, allowsRange, type Response} from 'vfresh';
createServer((req,res)=>{const values:boolean[]=[current(req.headers,res),preconditionFailed(req.headers,res),allowsRange(req.headers,res,{lastModifiedIsStrong:true})];void values;});
const response:Response={getHeader:()=>undefined};
void response;
// @ts-expect-error Current API requires a header getter.
current({},{});
