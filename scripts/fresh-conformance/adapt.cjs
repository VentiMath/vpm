"use strict";
const assert=require('node:assert/strict');
module.exports=source=>{
 const start=source.indexOf('"compares tag contents as supplied');
 assert(start>=0);const end=source.indexOf('it.each',start);
 const part=source.slice(start,end);assert(part.includes('true,'));source=source.slice(0,start)+part.replace('true,','false,')+source.slice(end);
 for(const row of ["{ value: '\"foo bar\"', etag: '\"foo bar\"', expected: true }", "{ value: '\"\\u0100\\x7f\"', etag: '\"\\u0100\\x7f\"', expected: true }"]){assert(source.includes(row),row);source=source.replace(row,row.replace('true','false'));}
 return source;
};
