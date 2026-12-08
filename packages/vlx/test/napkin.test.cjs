'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {renderMath,parseMath}=require('..');
const {layout}=require('../layout.cjs');
test('AMS implication retains relation spacing plus explicit thick spaces',()=>{
 for(const display of [false,true]){
  const a=layout(parseMath(String.raw`a \implies b`),{display});
  const b=layout(parseMath(String.raw`a \;\Longrightarrow\; b`),{display});
  assert.equal(a.w,b.w);assert.equal(a.h,b.h);assert.equal(a.d,b.d);
  const rendered=renderMath(String.raw`a \implies b`,{display});
  assert.match(rendered.mathml,/<mo>⟹<\/mo>/);assert.match(rendered.mathml,/mspace width="0.278em"/);
  assert.match(rendered.html,/\\implies/);assert.doesNotMatch(rendered.svg,/<image/);
 }
});
test('large conjunction and disjunction have real outlines and correct script layout',()=>{
 for(const [command,char] of [['bigwedge','⋀'],['bigvee','⋁']]){
  const tex='\\'+command+'_{i=1}^{n}x_i',inline=renderMath(tex),display=renderMath(tex,{display:true});
  assert.match(inline.mathml,/<msubsup><mo>/);assert.match(display.mathml,/<munderover><mo>/);
  assert(inline.mathml.includes(char));assert(display.mathml.includes(char));
  assert.match(display.svg,/<path/);assert.doesNotMatch(display.svg,/<image/);
  assert(renderMath('\\'+command,{display:true}).height>renderMath('\\'+command).height);
  assert.match(renderMath('\\'+command+'\\nolimits_i^n',{display:true}).mathml,/<msubsup>/);
  assert.throws(()=>renderMath('\\newcommand{\\'+command+'}{x}x'),{code:'TEX'});
 }
 assert.throws(()=>renderMath(String.raw`\newcommand{\implies}{x}x`),{code:'TEX'});
 assert.throws(()=>renderMath(String.raw`\sign x`),{code:'TEX'},'Author macros are not guessed');
});
