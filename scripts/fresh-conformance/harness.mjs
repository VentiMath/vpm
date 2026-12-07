import mocha from 'mocha';
import assert from 'node:assert/strict';
import {format,inspect} from 'node:util';
export const {describe,it}=mocha;
it.each=rows=>(name,body)=>{for(const row of rows){const args=Array.isArray(row)?row:[row];const title=Array.isArray(row)?format(name,...args):name.replace(/\$([a-zA-Z]+)/g,(_,key)=>inspect(row?.[key]));it(title,()=>body(...args));}};
export const expect=value=>({toBe:expected=>assert.equal(value,expected),toEqual:expected=>assert.deepEqual(value,expected),not:{toHaveBeenCalled:()=>assert.equal(value.mock.calls.length,0)}});
const NativeDate=globalThis.Date;let now;
export const vi={fn(fn){const f=function(...args){f.mock.calls.push(args);return fn.apply(this,args);};f.mock={calls:[]};return f;},useFakeTimers(){now=NativeDate.now();globalThis.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}};},setSystemTime(value){now=+value;},useRealTimers(){globalThis.Date=NativeDate;}};
