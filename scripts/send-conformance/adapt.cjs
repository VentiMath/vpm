'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=directory=>{
 const file=directory+'/test/send.js';let source=fs.readFileSync(file,'utf8');
 const changes=[
  [".set('If-Match', '\"foo\", \"bar\", ' + res.headers.etag)\n              .expect(200, done)", ".set('If-Match', '\"foo\", \"bar\", ' + res.headers.etag)\n              .expect(412, done)"],
  [".set('If-Range', etag)\n              .set('Range', 'bytes=0-0')\n              .expect(206, '1', done)", ".set('If-Range', etag)\n              .set('Range', 'bytes=0-0')\n              .expect(200, '123456789', done)"],
 ];
 for(const [before,after]of changes){assert.equal(source.split(before).length,2,'exactly one validator assertion');source=source.replace(before,after);}
 source=source.replace("'should respond with 200 when ETag matched'", "'rejects a matching weak ETag for If-Match (VPM strong-validator contract)'")
  .replace("'should respond with parts when etag unchanged'", "'sends the full file for a matching weak If-Range tag (VPM strong-validator contract)'");
 fs.writeFileSync(file,source);
};
