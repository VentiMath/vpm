import mocha from 'mocha';
import assert from 'node:assert';
import {format} from 'node:util';
export {assert};
export const {describe,it}=mocha;
it.each=rows=>(name,body)=>{for(const row of rows){const args=Array.isArray(row)?row:[row];it(format(name,...args),()=>body(...args));}};
