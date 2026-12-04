'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{stripVTControlCharacters:strip}=require('node:util');
const api=require(process.env.VPM_CLIUI_ENTRY||'../../packages/visaacs-cliui/index.cjs'),current=require('@isaacs/cliui').cliui,app=require('cliui-app');
const render=factory=>{const u=factory({width:3});u.div({text:'\x1b[32mgreen labels\x1b[39m'});return u.toString();};
const record={target:'@isaacs/cliui 9.0.0',appControl:'@isaacs/cliui 8.0.2',input:{width:3,text:'\x1b[32mgreen labels\x1b[39m'},current:render(current),app:render(app),vpm:render(api.cliui)};
assert.equal(strip(record.current).replace(/\n/g,''),'greenlab');assert.equal(strip(record.vpm).replace(/\n/g,''),'greenlabels');assert.equal(record.vpm,record.app);
if(process.argv.includes('--record'))fs.writeFileSync(__dirname+'/regressions.json',JSON.stringify(record,null,2)+'\n');else assert.deepEqual(record,require('./regressions.json'));
console.log('Pinned upstream colored hard-wrap data loss is corrected without changing the app control output.');
