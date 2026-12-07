'use strict';
const assert=require('node:assert/strict');
module.exports = function adapt(source,name) {
 if(name!=='format')return source;
 const expectations=[
  ['/Invalid type: text\\//','/invalid media type/'],
  ['/Invalid type:  text\\/html/','/invalid media type/'],
  ['/Invalid parameter name: foo\\//','/invalid parameter name/'],
  ['/Invalid parameter value: bar\\u0000/','/invalid parameter value/'],
  ['/Invalid parameter value/','/invalid parameter value/'],
 ];
 for(const [before,after] of expectations){assert.equal(source.split(before).length,2,'unique upstream error expectation: '+before);source=source.replace(before,after);}
 return source;
};
