'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),path=require('node:path');
const root=process.env.VPM_TYPE_IS_ENTRY||'..',api=require(root);
const original=require('../../../scripts/type-is-conformance/node_modules/type-is');
test('current matchers preserve original configured keys and request array headers',()=>{
 const value=new api.TypeIs(['json','text/*','+json']);
 for(const input of ['application/json','text/HTML','application/problem+json','image/png'])assert.equal(value.is(input),new original.TypeIs(['json','text/*','+json']).is(input));
 assert.equal(value.request({headers:{'content-length':'0','content-type':['application/json','text/html']}}),'json');
 assert.equal(new api.TypeIs([]).is('text/html'),undefined);
});
test('configured and direct parameters ignore inherited values and isolate snapshots',()=>{
 const list=['application/json; profile=Exact; charset=utf-8'];const m=new api.TypeIs(list);list[0]='text/html';
 assert.equal(m.is('application/json; profile=Exact; charset=UTF-8'), 'application/json; profile=Exact; charset=utf-8');
 assert.equal(m.is('application/json; profile=exact; charset=UTF-8'), undefined);
 const parameters=Object.create({profile:'Exact',charset:'utf-8'});
 const value={type:'application/json',parameters};assert.equal(new original.TypeIs(['application/json; profile=Exact; charset=utf-8']).contentType(value), 'application/json; profile=Exact; charset=utf-8');assert.equal(m.contentType(value),undefined);
 parameters.profile='Exact';parameters.charset='UTF-8';assert.equal(m.contentType(value),'application/json; profile=Exact; charset=utf-8');
});
test('custom lookup arrays and parameter normalizers retain order without retaining mutable lists',()=>{
 const values=['application/yaml','text/yaml'];let expectedCalls=0;
 const m=new api.TypeIs(['yaml;profile=Mixed'],{lookup:()=>values,parameterValue:(key,value)=>{expectedCalls++;return value.toLowerCase();}});
 values.length=0;assert.equal(expectedCalls,1);assert.equal(m.is('text/yaml;profile=MIXED'),'yaml;profile=Mixed');assert.equal(expectedCalls,2);
 assert.equal(m.is('text/yaml'),undefined);
});
test('body checks use own fields and read the request headers once',()=>{
 let reads=0;const request={get headers(){reads++;return {'content-length':'0','content-type':'application/json'};}};
 assert.equal(new api.TypeIs(['json']).request(request),'json');assert.equal(reads,1);
 for(const length of ['', '-1','1e3','0x1',null,0,'1\n'])assert.equal(api.hasBody({headers:{'content-length':length}}),false);
 assert.equal(new api.TypeIs(['json']).request({headers:Object.create({'content-length':'1','content-type':'application/json'})}),undefined);
});
test('ASCII validation precedes folding and compiled matching is case insensitive',()=>{
 assert.equal(new original.TypeIs(['*/*']).is('text/K'),'*/*');assert.equal(new api.TypeIs(['*/*']).is('text/K'),undefined);
 assert.equal(api.match('TEXT/HTML')('text/html'),true);assert.equal(api.match('text/html')('TEXT/HTML'),true);
 assert.equal(new original.TypeIs(['json']).contentType({type:'Application/JSON',parameters:{}}),undefined);
 assert.equal(new api.TypeIs(['json']).contentType({type:'Application/JSON',parameters:{}}),'json');
 assert.throws(()=>new api.TypeIs(['text/K']),TypeError);
});
test('generated current wildcard and suffix matches agree with 3.0.0',()=>{
 let seed=17;const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const majors=['text','application','image','x.test'],minors=['html','json','x+y+json','svg+xml','vnd.!foo','x+','x*token'];
 for(let i=0;i<20000;i++){const actual=majors[next()%majors.length]+'/'+minors[next()%minors.length],expected=[actual,'*/*','text/*','*/*+json','*/json','application/*+xml'][next()%6];assert.equal(api.match(expected)(actual),original.match(expected)(actual));}
});
test('malformed options and inputs do not invoke coercion',()=>{
 const hostile={toString(){throw Error('coercion');}};
 for(const value of [undefined,null,1,hostile,Symbol()]){assert.throws(()=>api.match(value),TypeError);assert.throws(()=>api.normalize(value),TypeError);assert.throws(()=>new api.TypeIs(value),TypeError);}
 for(const options of [{lookup:1},{parameterValue:1},{lookup:()=>[1]}])assert.throws(()=>new api.TypeIs(['json'],options),TypeError);
 assert.throws(()=>new api.TypeIs(['json']).is(hostile),TypeError);
 assert.equal(api.match('text/*')(hostile),false);
});
test('current imports are identical and do not load the legacy MIME database',async()=>{
 const file=require.resolve(root),esm=await import(require('node:url').pathToFileURL(file).href);assert.equal(esm.default,api);assert.equal(esm.TypeIs,api.TypeIs);
 require('node:child_process').execFileSync(process.execPath,['-e',`require(${JSON.stringify(file)});if(Object.keys(require.cache).some(p=>/[/\\\\](vmime-types|vmime-db|vmedia-typer)[/\\\\]/.test(p)))throw Error('unexpected legacy dependency');`]);
});
