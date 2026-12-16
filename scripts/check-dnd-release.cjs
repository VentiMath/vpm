'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
(async()=>{const dir=path.resolve(process.argv[2]),published=process.argv.includes('--published'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'release-manifest.json')));assert.equal(manifest.packages.length,1);const pkg=manifest.packages[0];assert.equal(pkg.name,'vhello-pangea-dnd');assert.deepEqual(pkg.dependencies,{});
const consumer=JSON.parse(fs.readFileSync(path.join(dir,'consumer-package.json')));
assert.deepEqual(consumer,{dependencies:{[pkg.name]:pkg.url}});
assert.equal(pkg.url,'https://github.com/VentiMath/vpm/releases/download/'+manifest.tag+'/'+pkg.asset);
const hash=data=>createHash('sha256').update(data).digest('hex');assert.equal(hash(fs.readFileSync(path.join(dir,pkg.asset))),pkg.sha256);if(published){const r=await fetch(pkg.url);assert(r.ok,'Public archive download: '+r.status);assert.equal(hash(Buffer.from(await r.arrayBuffer())),pkg.sha256);}require('./dnd-conformance/consumer.cjs').verify(published?pkg.url:'file:'+path.join(dir,pkg.asset),manifest);console.log(published?'Public release bytes and fresh root URL installs verified.':'Committed release archives verified.');})().catch(e=>{console.error(e);process.exitCode=1;});
