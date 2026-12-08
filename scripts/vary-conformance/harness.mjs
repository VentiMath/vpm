import mocha from 'mocha';
import assert from 'node:assert/strict';
import {format} from 'node:util';
export const {describe,it}=mocha;
for(const fn of [it,describe]) fn.each=rows=>(name,body)=>{for(const row of rows){const args=Array.isArray(row)?row:[row];fn(format(name,...args),()=>body(...args));}};
export const expectTypeOf=()=>{throw Error('Compile type assertions separately');};
export const expect=value=>({toBe:expected=>assert.equal(value,expected),toEqual:expected=>assert.deepEqual(value,expected),toThrow:expected=>assert.throws(value,expected),not:{toThrow:()=>assert.doesNotThrow(value)}});
