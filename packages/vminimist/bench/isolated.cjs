'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
function parse(name, args, options, expected) {
  return {name, make(location) {
    const parser = require(location);
    return () => parser(args, options);
  }, validate(value) {assert.deepEqual(value, expected);}};
}
run({
  root, upstream:path.join(root,'test/fixtures/minimist-1.2.8.cjs'), vpm:root,
  cases:[
    parse('Functions Framework startup', ['node','functions-framework','--port=08080',
      '--target','register','--source','lib','--signature-type=http','--timeout','30',
      '--ignored-routes','/health'], {string:['port','target','signature-type','source','timeout','ignored-routes']},
      {_:['node','functions-framework'],port:'08080',target:'register',source:'lib',
        'signature-type':'http',timeout:'30','ignored-routes':'/health'}),
    parse('Long flags', ['--port','8080','--log-execution-id','--no-cache'], undefined,
      {_:[],port:8080,'log-execution-id':true,cache:false}),
    parse('Aliases', ['-v','-t','sample'], {boolean:'verbose',alias:{target:'t',verbose:'v'}},
      {_:[],verbose:true,v:true,t:'sample',target:'sample'}),
    parse('Repeated options', Array.from({length:32},(_,i)=>'--id='+i), undefined,
      {_:[],id:Array.from({length:32},(_,i)=>i)}),
  ],
  files:['index.js','bench/isolated.cjs','test/fixtures/minimist-1.2.8.cjs'],
}).catch(error => {console.error(error);process.exitCode=1;});
