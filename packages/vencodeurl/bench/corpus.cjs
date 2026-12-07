"use strict";
const rows = [
 ['short plain URL', '/items/item-', '/items/item-'],
 ['already encoded', '/a%20b?next=%2Fhome&id=', '/a%20b?next=%2Fhome&id='],
 ['spaces and markup', '/a b <tag> "quoted"/', '/a%20b%20%3Ctag%3E%20%22quoted%22/'],
 ['Unicode', '/café/你好/😀/', '/caf%C3%A9/%E4%BD%A0%E5%A5%BD/%F0%9F%98%80/'],
 ['2 KB plain path', '/segment'.repeat(256), '/segment'.repeat(256)],
 ['many existing escapes', '/%20%2F%aB%FF'.repeat(32), '/%20%2F%aB%FF'.repeat(32)],
 ['long unsafe run', '日% '.repeat(1024), '%E6%97%A5%25%20'.repeat(1024)],
];
module.exports=Object.fromEntries(rows.map(([name,input,output])=>[name,Array.from({length:32},(_,i)=>({input:input+i,output:output+i}))]));
