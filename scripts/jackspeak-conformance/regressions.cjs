'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const up=require('jackspeak'),vpm=require(process.env.VPM_JACKSPEAK_ENTRY||'../../packages/vjackspeak/index.cjs');
function observe(api){const env={APP_N:'7'},j=api.jack({envPrefix:'APP',env}).num({n:{default:2}});j.parse([]);delete env.APP_N;const afterDelete=j.parse([]).values.n;
 const partial=api.jack();try{partial.opt({good:{short:'g'},'bad name':{}})}catch{}
 const defaults=api.jack().num({n:{default:-1,validate:n=>n>0}});let invalidDefaultAccepted;try{defaults.parse([]);invalidDefaultAccepted=true;}catch{invalidDefaultAccepted=false;}
 return {afterDelete,reservedShortsAfterFailedBatch:Object.keys(partial.shorts),invalidDefaultAccepted};}
const record={target:'jackspeak 4.2.3',current:observe(up),vpm:observe(vpm)};
assert.equal(record.current.afterDelete,7);assert.equal(record.vpm.afterDelete,2);assert.deepEqual(record.current.reservedShortsAfterFailedBatch,['g','good']);assert.deepEqual(record.vpm.reservedShortsAfterFailedBatch,[]);assert.equal(record.current.invalidDefaultAccepted,true);assert.equal(record.vpm.invalidDefaultAccepted,false);
if(process.argv.includes('--record'))fs.writeFileSync(__dirname+'/regressions.json',JSON.stringify(record,null,2)+'\n');else assert.deepEqual(record,require('./regressions.json'));console.log('Stale environment defaults, partial registration and unchecked defaults reproduced and corrected.');
