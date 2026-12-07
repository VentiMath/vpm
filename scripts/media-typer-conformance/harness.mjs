import mocha from 'mocha';
import assert from 'node:assert/strict';
import {format} from 'node:util';
export {assert};
export const {describe,it}=mocha;
for (const fn of [it,describe]) fn.each=rows=>(name,body)=>{for(const row of rows){const args=Array.isArray(row)?row:[row];fn(format(name,...args),()=>body(...args));}};
export const expect=value=>({toBe:expected=>assert.equal(value,expected),toThrow:expected=>assert.throws(value,expected)});
