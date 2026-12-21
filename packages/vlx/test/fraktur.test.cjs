'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const path=require('node:path');
const consumer=process.env.VPM_VLX_CONSUMER&&createRequire(path.join(process.env.VPM_VLX_CONSUMER,'package.json'));
const load=consumer?(name='index')=>consumer(name==='index'?'vlx':'vlx/'+name):require('../../../scripts/vlx-conformance/load.cjs');
const {createRenderer,renderDocument,renderMath,parseMath}=load();
const ink=r=>r.svg.replace(/<title>[^<]*<\/title>/g,'');
const paths=r=>Array.from(r.svg.matchAll(/<path d="([^"]+)"/g),m=>m[1]);
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
// Unicode does not assign mathematical-plane code points to C, H, I, R and Z.
const alphabet=Array.from('𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷');

test('Fraktur has 52 distinct outlines with matching Unicode geometry and accessible source',()=>{
 const outlines=new Set();
 for(const [i,ch] of alphabet.entries()){
  const letter=letters[i],ordinary=paths(renderMath(letter));
  for(const display of [false,true]){
   const direct=renderMath(ch,{display});
   for(const tex of ['\\mathfrak '+letter,'\\mathfrak{'+letter+'}']){
    const r=renderMath(tex,{display}),drawn=paths(r);
    assert.equal(drawn.length,1,letter);
    assert.notDeepEqual(drawn,ordinary,letter);
    outlines.add(drawn[0]);
    assert.deepEqual(drawn,paths(direct),letter);
    assert.deepEqual([r.width,r.height,r.baseline],[direct.width,direct.height,direct.baseline],letter);
    assert(r.mathml.includes('<mi>'+ch+'</mi>'));
    assert(r.mathml.includes('mathvariant="fraktur"'));
    assert(r.html.includes('<annotation encoding="application/x-tex">'+tex+'</annotation>'));
    assert(r.svg.includes('<title>'+tex+'</title>'));
   }
  }
 }
 assert.equal(outlines.size,52);
 // NewCM p descends .215em. C adds a .001em italic correction to its .612em advance.
 for(const [letter,width,height,baseline] of [['p',10.56,14.624,9.904],['C',12.368,13.936,12.272]]){
  const r=renderMath('\\mathfrak '+letter,{fontSize:16});
  assert.deepEqual([r.width,r.height,r.baseline],[width,height,baseline]);
 }
});

test('one token or one group sets the alphabet, including inside another script',()=>{
 for(const [tex,control] of [
  ['\\mathfrak p_i','𝔭_i'],['A_\\mathfrak p','A_𝔭'],['\\mathfrak pq','𝔭q'],
  ['\\mathfrak{pQ2}z','𝔭𝔔2z'],['\\mathfrak{p_{i}q}^k','𝔭_{𝔦}𝔮^k'],
  ['\\mathfrak{a\\mathrm{b}c}','𝔞\\mathrm{b}𝔠'],
 ]){
  for(const display of [false,true]){
   const a=renderMath(tex,{display}),b=renderMath(control,{display});
   assert.deepEqual(paths(a),paths(b),tex);
   assert.deepEqual([a.width,a.height,a.baseline],[b.width,b.height,b.baseline],tex);
  }
 }
 assert.match(renderMath('A_\\mathfrak p').mathml,/<msub><mi>A<\/mi><mstyle mathvariant="fraktur"><mi>𝔭/);
 assert.match(renderMath('\\mathfrak p_i').mathml,/<\/mstyle><mi>i<\/mi><\/msub>/);
});

test('restriction groups delimit scripts and relations have their own glyphs and spacing',()=>{
 const a=renderMath('f\\bgroup\\restriction_{K}\\egroup^2'),b=renderMath('f{\\restriction_{K}}^2');
 assert.equal(ink(a),ink(b));
 assert.equal(ink(renderMath('\\bgroup a\\bgroup b\\egroup c\\egroup')),ink(renderMath('{a{b}c}')));
 for(const [command,glyph] of [['restriction','↾'],['twoheadrightarrow','↠'],['trianglelefteq','⊴']]){
  const tex='x\\'+command+' y';
  assert.equal(parseMath(tex).children[1].class,'rel');
  assert.equal(ink(renderMath(tex)),ink(renderMath('x'+glyph+'y')));
  assert(renderMath(tex).mathml.includes('<mo>'+glyph+'</mo>'));
  assert(renderMath(tex).width>renderMath('x{'+glyph+'}y').width);
 }
});

test('document math and both picture paths use the Fraktur outlines',async()=>{
 const tex='A_\\mathfrak p',renderer=createRenderer(),{renderPng}=load('png');
 const {renderProblemPng,renderProblemSvg}=load('problem');
 const source='At $'+tex+'$.\\['+tex+'\\]';
 for(const doc of [renderer.renderText(source),renderDocument(source)]){
  assert.equal(doc.html.split('<mi>𝔭</mi>').length-1,2);
  assert.equal(doc.html.split('application/x-tex">'+tex+'</annotation>').length-1,2);
 }
 for(const display of [false,true]){
  const png=async t=>(await renderPng(renderer,t,{display})).data;
  assert.deepEqual(await png(tex),await png('A_𝔭'));
  assert.notDeepEqual(await png(tex),await png('A_p'));
 }
 const page=t=>({statement:'Find $'+t+'$.'});
 assert.deepEqual(paths(renderProblemSvg(page(tex))),paths(renderProblemSvg(page('A_𝔭'))));
 assert.deepEqual(renderProblemPng(page(tex)),renderProblemPng(page('A_𝔭')));
 assert.notDeepEqual(renderProblemPng(page(tex)),renderProblemPng(page('A_p')));
});

test('missing arguments, mismatched groups and unsupported notation still fail',()=>{
 for(const tex of ['\\mathfrak','\\mathfrak{p','\\mathfrak_i','\\mathfrak p_','\\mathfrak{\\unknown}',
  '\\newcommand{\\mathfrak}{x}x','\\bgroup x','\\egroup','\\bgroup x}','{x\\egroup','\\bgroup x\\egroupmore','\\unknownket{x}']){
  assert.throws(()=>renderMath(tex),{code:'TEX'},tex);
 }
 for(const glyph of ['\u{1D506}','\u0378'])assert.throws(()=>renderMath('\\mathfrak{'+glyph+'}'),{code:'UNSUPPORTED_GLYPH'});
 assert.throws(()=>renderMath('\\bgroup '.repeat(70)+'p'+'\\egroup '.repeat(70)),{code:'LIMIT'});
});
