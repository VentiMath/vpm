'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {current,vpm,fixture,invoke,lines}=require('./fixture.cjs');const f=fixture(),record={};
try{
 const check=(name,args,want,upstream)=>{const a=invoke(vpm,args,f.dir),b=invoke(current,args,f.dir);assert.equal(a.code,0,a.err);assert.equal(b.code,0,b.err);assert.deepEqual(lines(a),want);assert.deepEqual(lines(b),upstream);record[name]={args,upstream:lines(b),vpm:lines(a)};};
 check('cwd-literal',['--cwd=elsewhere','[xy].txt'],['[xy].txt'],['x.txt']);
 check('launch-directory-leak',['--cwd=elsewhere','a.txt'],[],['a.txt']);
 check('backslash-separator',['--all','--windows-path-no-escape','nested\\*.txt'],['nested/c.txt'],[]);
 const args=['--cwd=elsewhere','-c',process.execPath,'-g',f.dump,'*.txt'];
 const a=invoke(vpm,args,f.dir),b=invoke(current,args,f.dir);assert.equal(a.code,0,a.err);assert.equal(b.code,0,b.err);assert.equal(JSON.parse(a.out).cwd,fs.realpathSync(f.dir+'/elsewhere'));assert.equal(JSON.parse(b.out).cwd,fs.realpathSync(f.dir));
 record['command-cwd']={upstream:'launch directory',vpm:'--cwd directory'};
 if(process.env.RECORD)fs.writeFileSync(process.env.RECORD,JSON.stringify(record,null,2)+'\n');
 console.log('Four current-upstream/VPM cwd and separator regressions reproduced.');
}finally{f.close();}
